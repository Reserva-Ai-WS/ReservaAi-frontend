"use client";

import {useEffect,useState, type FormEvent } from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import {ChevronDown, CircleX, Info} from "lucide-react";
import {Dialog , DialogClose, DialogContent, DialogDescription, DialogTitle} from "@/components/ui/dialog";
import {Campo , classeCampo} from "@/components/form/Campo";
import { lerProblema, mensagemDe} from "@/lib/problem";
import { consultarSalasDisponiveis } from "./disponibilidade";
import { HORA_MAX, HORA_MIN, foraDoExpediente, inicioNoPassado, ehFimDeSemana } from "./contrato";
import {
    dataMinima, errosDoProblema, validar,
    type CampoReserva , type ErrosReserva , type NovaReservaForm, type SalaOpcao
} from "./novaReserva";

interface Props {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    salas: SalaOpcao[];
    salaInicialId?: string | number;
}

function Formulario({ salas, salaInicialId, onCancelar, onSucesso}: {
    salas: SalaOpcao[]; salaInicialId?: string | number; onCancelar?: () => void; onSucesso: () => void;
}){

    const router = useRouter();
    const [valores, setValores] = useState<NovaReservaForm>({
        salaId :salaInicialId !== undefined ? String(salaInicialId) : "",
        data : "", horaInicio: "", horaFim: "", justificativa: "",
    });
    const [erros, setErros] = useState<ErrosReserva>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [enviando , setEnviando] = useState(false);
    const [resultado, setResultado] = useState<{chave: string; lista: SalaOpcao[] | null} | null>(null);

    const periodoValido = !!valores.data && !!valores.horaInicio && !!valores.horaFim
        && !ehFimDeSemana(valores.data)
        && valores.data >= dataMinima() && valores.horaFim > valores.horaInicio
        && !foraDoExpediente(valores.horaInicio) && !foraDoExpediente(valores.horaFim)
        && !inicioNoPassado(valores.data, valores.horaInicio);
    const chave = periodoValido ? `${valores.data}|${valores.horaInicio}|${valores.horaFim}` : null;

    useEffect(() => {
        if (!chave) return;
        const [data, inicio, fim] = chave.split("|");
        const cancelar = new AbortController();

        // se a consulta falhar (null), mantém a lista completa: o back valida de qualquer forma no envio
        consultarSalasDisponiveis(data, inicio, fim, cancelar.signal)
            .then((lista) => setResultado({ chave, lista }))
            .catch(() => { if (!cancelar.signal.aborted) setResultado({ chave, lista: null }); });

        return () => cancelar.abort();
    }, [chave]);

    const disponiveis = chave && resultado?.chave === chave ? resultado.lista : null;
    const buscando = !!chave && resultado?.chave !== chave;
    const opcoes = disponiveis ?? salas;

    // só vale a sala escolhida se ela ainda estiver entre as opções
    const salaId = opcoes.some((o) => String(o.id) === valores.salaId) ? valores.salaId : "";
    const salaIndisponivel = !!valores.salaId && !salaId;
    const erroSala = erros.salaId
        ?? (disponiveis?.length === 0 ? "Nenhuma sala disponível nesse período."
            : salaIndisponivel ? "A sala escolhida não está disponível nesse período." : undefined);

    function alterar(nome: CampoReserva, valor: string) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined })); // limpa o erro ao editar o campo
        setErroGeral(null);
    }

    const props = (nome: Exclude<CampoReserva, "salaId">) => ({
        id: nome,
        value: valores[nome],
        disabled: enviando,
        "aria-invalid": !!erros[nome],
        "aria-describedby": erros[nome] ? `${nome}-erro` : undefined,
        onChange: (e: { target: { value: string } }) => alterar(nome, e.target.value),
    });

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const dados = { ...valores, salaId };
        const invalidos = validar(dados);
        if (!invalidos.salaId && erroSala) invalidos.salaId = erroSala;
        if (Object.keys(invalidos).length) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            // 1) confere de novo, no momento do envio, se a sala está livre nesse dia e horário
            const livres = await consultarSalasDisponiveis(dados.data, dados.horaInicio, dados.horaFim);
            if (livres && !livres.some((l) => String(l.id) === dados.salaId)) {
                setErros({ salaId: "A sala escolhida não está mais disponível nesse período." });
                setResultado({ chave: chave ?? "", lista: livres });
                return;
            }

            // 2) disponível: cria a reserva
            const res = await fetch("/api/reservas/salas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...dados, justificativa: dados.justificativa.trim() }),
            });

            if (res.ok) {
                toast.success("Reserva solicitada! Ela ficará pendente até ser aprovada.");
                router.refresh(); // atualiza calendário e painel sem recarregar a página
                onSucesso();
                return;
            }

            const problema = await lerProblema(res);
            const porCampo = errosDoProblema(problema);
            if (Object.keys(porCampo).length) setErros(porCampo);
            else setErroGeral(mensagemDe(problema, "Não foi possível solicitar a reserva."));
        } catch {
            setErroGeral("Não foi possível conectar ao servidor. Tente novamente em instantes.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="mt-4 space-y-4">
            <Campo id="salaId" rotulo="Sala" erro={erroSala} dica={buscando ? "Verificando as salas disponíveis..." : undefined}>
                <div className="relative">
                    <select
                        id="salaId" value={salaId} disabled={enviando}
                        onChange={(e) => alterar("salaId", e.target.value)}
                        aria-invalid={!!erroSala} aria-describedby={erroSala ? "salaId-erro" : undefined}
                        className={`${classeCampo(erroSala)} cursor-pointer disabled:cursor-not-allowed appearance-none pr-11 ${salaId ? "" : "text-slate-400"}`}
                    >
                        <option value="" disabled>Selecione</option>
                        {opcoes.map((o) => (
                            <option key={o.id} value={String(o.id)} className="text-[#151520]">{o.nome}</option>
                        ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2" />
                </div>
            </Campo>

            <Campo id="data" rotulo="Data" erro={erros.data}>
                <input {...props("data")} type="date" min={dataMinima()} className={classeCampo(erros.data)} />
            </Campo>

            <div className="grid grid-cols-2 gap-4">
                <Campo id="horaInicio" rotulo="Horário - Início" erro={erros.horaInicio}>
                    <input {...props("horaInicio")} type="time" min={HORA_MIN} max={HORA_MAX} className={classeCampo(erros.horaInicio)} />
                </Campo>
                <Campo id="horaFim" rotulo="Horário - Fim" erro={erros.horaFim}>
                    <input {...props("horaFim")} type="time" min={HORA_MIN} max={HORA_MAX} className={classeCampo(erros.horaFim)} />
                </Campo>
            </div>

            <Campo id="justificativa" rotulo="Finalidade" erro={erros.justificativa}>
                <input {...props("justificativa")} maxLength={500} autoComplete="off"
                       placeholder="Ex.: Aula prática, reunião de equipe" className={classeCampo(erros.justificativa)} />
            </Campo>

            <div className="flex items-start gap-3 rounded-xl bg-[#e8edf8] p-4 text-[15px] leading-snug">
                <Info className="mt-0.5 size-5 shrink-0 text-[#0d1f33]" />
                <p>
                    Sua solicitação ficará como <b>Pendente</b> até ser aprovada.<br />
                    Após isso, você será notificado se a reserva foi confirmada
                </p>
            </div>

            {erroGeral && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erroGeral}</p>}

            <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={onCancelar} disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed border border-[#2a2275] bg-white text-base font-semibold text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-60">
                    Cancelar
                </button>
                <button type="submit" disabled={enviando || !salaId}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60">
                    {enviando ? "Enviando..." : "Solicitar Reserva"}
                </button>
            </div>
        </form>
    );
}


export function ModalNovaReservaSala({ open, onOpenChange, salas, salaInicialId }: Props) {
    const fechar = () => onOpenChange(false);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-8"
            >
                <DialogClose asChild>
                    <button type="button" aria-label="Fechar"
                            className="absolute cursor-pointer right-5 top-5 rounded-full text-[#0b0b5e] hover:opacity-70">
                        <CircleX className="size-9" />
                    </button>
                </DialogClose>

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Nova Reserva de Sala</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Reserva - Sala</DialogDescription>

                <Formulario salas={salas} salaInicialId={salaInicialId} onCancelar={fechar} onSucesso={fechar} />
            </DialogContent>
        </Dialog>
    );

}