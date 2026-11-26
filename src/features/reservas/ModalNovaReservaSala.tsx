"use client";

import {useEffect,useState, type FormEvent } from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import { ChevronDown } from "lucide-react";
import {Dialog , DialogContent, DialogDescription, DialogTitle} from "@/components/ui/dialog";
import {Campo , classeCampo} from "@/components/form/Campo";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { solicitarReservaSala } from "./api";
import { consultarSalasDisponiveis } from "./disponibilidade";
import { HORA_MAX, HORA_MIN, foraDoExpediente, inicioNoPassado, ehFimDeSemana } from "./contrato";
import {
    dataMinima, errosDoProblema, validar,
    type CampoReserva , type ErrosReserva , type NovaReservaForm, type SalaOpcao
} from "./novaReserva";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";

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

        consultarSalasDisponiveis(data, inicio, fim, cancelar.signal)
            .then((lista) => setResultado({ chave, lista }))
            .catch(() => { if (!cancelar.signal.aborted) setResultado({ chave, lista: null }); });

        return () => cancelar.abort();
    }, [chave]);

    const disponiveis = chave && resultado?.chave === chave ? resultado.lista : null;
    const buscando = !!chave && resultado?.chave !== chave;
    const opcoes = disponiveis ?? salas;

    const salaId = opcoes.some((o) => String(o.id) === valores.salaId) ? valores.salaId : "";
    const salaIndisponivel = !!valores.salaId && !salaId;
    const erroSala = erros.salaId
        ?? (disponiveis?.length === 0 ? "Nenhuma sala disponível nesse período."
            : salaIndisponivel ? "A sala escolhida não está disponível nesse período." : undefined);

    function alterar(nome: CampoReserva, valor: string) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined }));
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
            const livres = await consultarSalasDisponiveis(dados.data, dados.horaInicio, dados.horaFim);
            if (livres && !livres.some((l) => String(l.id) === dados.salaId)) {
                setErros({ salaId: "A sala escolhida não está mais disponível nesse período." });
                setResultado({ chave: chave ?? "", lista: livres });
                return;
            }

            await solicitarReservaSala(dados);
            toast.success("Reserva solicitada! Ela ficará pendente até ser aprovada.");
            router.refresh();
            onSucesso();
        } catch (e) {
            if (!(e instanceof ApiError)) {
                setErroGeral(ERRO_CONEXAO);
                return;
            }
            const porCampo = errosDoProblema(e.problema);
            if (Object.keys(porCampo).length) setErros(porCampo);
            else setErroGeral(e.message);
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

            <Aviso>Notificaremos você por e-mail assim que a confirmação da sua reserva for concluída</Aviso>

            {erroGeral && <MensagemErro>{erroGeral}</MensagemErro>}

            <div className="grid grid-cols-2 gap-4">
                <Botao variante="secundario" disabled={enviando} onClick={onCancelar}>Cancelar</Botao>
                <Botao
                    type="submit"
                    disabled={!salaId}
                    carregando={enviando}
                    textoCarregando="Enviando..."
                >
                    Solicitar Reserva
                </Botao>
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
                <BotaoFechar onClick={fechar} />

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Nova Reserva de Sala</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Reserva - Sala</DialogDescription>

                <Formulario salas={salas} salaInicialId={salaInicialId} onCancelar={fechar} onSucesso={fechar} />
            </DialogContent>
        </Dialog>
    );

}