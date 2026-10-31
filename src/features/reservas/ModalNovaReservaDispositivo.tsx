"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, CircleX, Info, Minus, Plus } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Campo, classeCampo } from "@/components/form/Campo";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { cn } from "@/lib/utils";
import { consultarDispositivosDisponiveis } from "./disponibilidade";
import { dataComAntecedencia } from "./novaReserva";
import { HORA_MAX, HORA_MIN, foraDoExpediente, inicioNoPassado, ehFimDeSemana } from "./contrato";
import {
    DISPOSITIVOS, errosDoProblema, normalizarTipo, validar,
    type CampoDispositivo, type ErrosDispositivo, type NovaReservaDispositivoForm, type TipoDispositivo,
} from "./novaReservaDispositivo";

interface Props {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    /** Dispositivo do botão clicado: "TABLET", "Tablet" ou o nome do item. */
    tipoInicial?: string;
}

function Seletor({ id, valor, desabilitado, erro, onChange, children }: {
    id: string; valor: string; desabilitado: boolean; erro?: string;
    onChange: (valor: string) => void; children: ReactNode;
}) {
    return (
        <div className="relative">
            <select
                id={id} value={valor} disabled={desabilitado} onChange={(e) => onChange(e.target.value)}
                aria-invalid={!!erro} aria-describedby={erro ? `${id}-erro` : undefined}
                className={`${classeCampo(erro)} cursor-pointer disabled:cursor-not-allowed appearance-none pr-11 ${valor ? "" : "text-slate-400"}`}
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2" />
        </div>
    );
}

function Formulario({ tipoInicial, onCancelar, onSucesso }: {
    tipoInicial?: string; onCancelar: () => void; onSucesso: () => void;
}) {
    const router = useRouter();
    const [valores, setValores] = useState<NovaReservaDispositivoForm>({
        tipo: normalizarTipo(tipoInicial) ?? "", quantidade: "1", data: "", horaInicio: "08:00", horaFim: "10:00", justificativa: "",
    });
    const [erros, setErros] = useState<ErrosDispositivo>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [resultado, setResultado] = useState<{ chave: string; disponivel: number | null } | null>(null);

    const horaFim = valores.horaFim;

    const periodoValido = !!valores.data && !!valores.horaInicio && !!horaFim && horaFim > valores.horaInicio
        && !ehFimDeSemana(valores.data)
        && !foraDoExpediente(valores.horaInicio) && !foraDoExpediente(horaFim)
        && valores.data >= dataComAntecedencia(0) && !inicioNoPassado(valores.data, valores.horaInicio);
    const chave = valores.tipo
        ? [valores.tipo, periodoValido ? valores.data : "", periodoValido ? valores.horaInicio : "", periodoValido ? horaFim : ""].join("|")
        : null;

    useEffect(() => {
        if (!chave) return;
        const [tipo, data, inicio, fim] = chave.split("|");
        const cancelar = new AbortController();

        // sem período válido consulta só o tipo; se a consulta falhar (null) o back valida no envio
        consultarDispositivosDisponiveis(tipo as TipoDispositivo, data, inicio, fim, cancelar.signal)
            .then((disponivel) => setResultado({ chave, disponivel }))
            .catch(() => { if (!cancelar.signal.aborted) setResultado({ chave, disponivel: null }); });

        return () => cancelar.abort();
    }, [chave]);

    const disponivel = chave && resultado?.chave === chave ? resultado.disponivel : null;
    const buscando = !!chave && resultado?.chave !== chave;
    const dispositivo = DISPOSITIVOS.find((d) => d.id === valores.tipo);

    const atual = Number.isInteger(Number(valores.quantidade)) && Number(valores.quantidade) >= 1 ? Number(valores.quantidade) : 1;

    useEffect(() => {
        if (disponivel !== null && disponivel >= 1 && Number(valores.quantidade) > disponivel) {
            setValores((v) => ({ ...v, quantidade: String(disponivel) }));
        }
    }, [disponivel, valores.quantidade]);

    function alterar(nome: CampoDispositivo, valor: string) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined })); // limpa o erro ao editar o campo
        setErroGeral(null);
    }

    function textoEstoque() {
        if (!dispositivo) return "Selecione o dispositivo para ver a quantidade disponível.";
        if (buscando) return "Verificando a disponibilidade...";
        if (disponivel === null) return "A quantidade indisponível. Verifique se preencheu todos os campos.";
        if (disponivel === 0) return `Não há ${dispositivo.plural} disponíveis ${periodoValido ? "neste período" : "no momento"}.`;
        return disponivel === 1
            ? "Tem 1 unidade disponível para reserva"
            : `Tem ${disponivel} unidades disponíveis para reserva`;
    }

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const dados = { ...valores, horaFim };
        const invalidos = validar(dados, disponivel);
        if (Object.keys(invalidos).length) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            // 1) confere de novo, no momento do envio, a quantidade livre nesse dia e horário
            const livres = await consultarDispositivosDisponiveis(
                dados.tipo as TipoDispositivo, dados.data, dados.horaInicio, dados.horaFim,
            );
            if (livres !== null && Number(dados.quantidade) > livres) {
                setErros({
                    quantidade: livres === 0
                        ? "Não há unidades disponíveis para este período."
                        : `Quantidade máxima disponível: ${livres}.`,
                });
                setResultado({ chave: chave ?? "", disponivel: livres });
                return;
            }

            // 2) disponível: cria a reserva
            const res = await fetch("/api/reservas/dispositivos", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...dados, quantidade: Number(dados.quantidade), justificativa: dados.justificativa.trim() }),
            });

            if (res.ok) {
                toast.success("Reserva solicitada! Ela ficará pendente até ser aprovada.");
                router.refresh();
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

    const botaoQtd = "grid size-12 place-items-center cursor-pointer disabled:cursor-not-allowed rounded-xl border border-[#2a2275] bg-white text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-40";

    return (
        <form onSubmit={enviar} noValidate className="mt-4 space-y-4">
            <Campo id="tipo" rotulo="Dispositivo" erro={erros.tipo}>
                <Seletor id="tipo" valor={valores.tipo} desabilitado={enviando} erro={erros.tipo}
                         onChange={(v) => alterar("tipo", v)}>
                    <option value="" disabled>Selecione</option>
                    {DISPOSITIVOS.map((d) => <option key={d.id} value={d.id} className="text-[#151520]">{d.rotulo}</option>)}
                </Seletor>
            </Campo>

            <Campo id="quantidade" rotulo="Quantidade" erro={erros.quantidade}>
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" aria-label="Diminuir quantidade" className={botaoQtd}
                            disabled={enviando || atual <= 1}
                            onClick={() => alterar("quantidade", String(Math.max(1, atual - 1)))}>
                        <Minus className="size-4" />
                    </button>
                    <input
                        id="quantidade" inputMode="numeric" value={valores.quantidade} disabled={enviando}
                        onChange={(e) => {
                            const digitado = e.target.value.replace(/\D/g, "").slice(0, 4);
                            const limitado = disponivel !== null && disponivel >= 1 && Number(digitado) > disponivel
                                ? String(disponivel)
                                : digitado;
                            alterar("quantidade", limitado);
                        }}
                        aria-invalid={!!erros.quantidade} aria-describedby={erros.quantidade ? "quantidade-erro" : undefined}
                        className={cn(classeCampo(erros.quantidade), "w-24 shrink-0 px-2 text-center")}
                    />
                    <button type="button" aria-label="Aumentar quantidade" className={botaoQtd}
                            disabled={enviando || buscando || (disponivel !== null && atual >= disponivel)}
                            onClick={() => alterar("quantidade", String(atual + 1))}>
                        <Plus className="size-4" />
                    </button>

                    <div className="flex min-w-[12rem] flex-1 items-center gap-2 rounded-xl bg-[#e8edf8] px-4 py-3 text-sm leading-snug">
                        <Info className="size-4 shrink-0 text-[#0d1f33]" />
                        <p aria-live="polite">{textoEstoque()}</p>
                    </div>
                </div>
            </Campo>

            <Campo id="data" rotulo="Data" erro={erros.data}>
                <input id="data" type="date" min={dataComAntecedencia(0)} value={valores.data} disabled={enviando}
                       onChange={(e) => alterar("data", e.target.value)}
                       aria-invalid={!!erros.data} aria-describedby={erros.data ? "data-erro" : undefined}
                       className={classeCampo(erros.data)} />
            </Campo>

            <div className="grid grid-cols-2 gap-4">
                <Campo id="horaInicio" rotulo="Horário - Início" erro={erros.horaInicio}>
                    <input id="horaInicio" type="time" min={HORA_MIN} max={HORA_MAX} value={valores.horaInicio} disabled={enviando}
                           onChange={(e) => alterar("horaInicio", e.target.value)}
                           aria-invalid={!!erros.horaInicio} aria-describedby={erros.horaInicio ? "horaInicio-erro" : undefined}
                           className={classeCampo(erros.horaInicio)} />
                </Campo>
                <Campo id="horaFim" rotulo="Horário - Fim" erro={erros.horaFim}>
                    <input id="horaFim" type="time" min={HORA_MIN} max={HORA_MAX} value={valores.horaFim} disabled={enviando}
                           onChange={(e) => alterar("horaFim", e.target.value)}
                           aria-invalid={!!erros.horaFim} aria-describedby={erros.horaFim ? "horaFim-erro" : undefined}
                           className={classeCampo(erros.horaFim)} />
                </Campo>
            </div>

            <Campo id="justificativa" rotulo="Finalidade" erro={erros.justificativa}>
                <input id="justificativa" value={valores.justificativa} disabled={enviando} maxLength={500} autoComplete="off"
                       onChange={(e) => alterar("justificativa", e.target.value)}
                       aria-invalid={!!erros.justificativa} aria-describedby={erros.justificativa ? "justificativa-erro" : undefined}
                       placeholder="Ex.: Aula prática, reunião de equipe" className={classeCampo(erros.justificativa)} />
            </Campo>

            <div className="flex items-start gap-3 rounded-xl bg-[#e8edf8] p-4 text-[15px] leading-snug">
                <Info className="mt-0.5 size-5 shrink-0 text-[#0d1f33]" />
                <p>Se a quantidade pedida não estiver disponível no período, o sistema avisa antes de enviar a solicitação</p>
            </div>

            {erroGeral && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erroGeral}</p>}

            <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={onCancelar} disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed border border-[#2a2275] bg-white text-base font-semibold text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-60">
                    Cancelar
                </button>
                <button type="submit" disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60">
                    {enviando ? "Enviando..." : "Solicitar Reserva"}
                </button>
            </div>
        </form>
    );
}

export function ModalNovaReservaDispositivo({ open, onOpenChange, tipoInicial }: Props) {
    const fechar = () => onOpenChange(false);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-8"
            >
                <DialogClose asChild>
                    <button type="button" aria-label="Fechar"
                            className="absolute right-5 top-5 cursor-pointer rounded-full text-[#0b0b5e] hover:opacity-70">
                        <CircleX className="size-9" />
                    </button>
                </DialogClose>

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Nova Reserva de Dispositivo</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Reserva - Dispositivo</DialogDescription>

                <Formulario key={tipoInicial ?? "nenhum"} tipoInicial={tipoInicial} onCancelar={fechar} onSucesso={fechar} />
            </DialogContent>
        </Dialog>
    );
}
