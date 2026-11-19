"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleX, Info, Loader2 } from "lucide-react";
import { SCROLL } from "@/lib/scrollbar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ICON_BY_TYPE } from "@/features/reservas/CancelarReserva";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { executarAcaoReserva } from "./acao";
import type { AcaoReserva, ReservaAprovacao } from "./types";
import { ROTULO_TIPO, descreverSolicitante, formatarPeriodo } from "./utils";

export interface AlvoAcao {
    reserva: ReservaAprovacao;
    acao: AcaoReserva;
}

const CONFIG: Record<AcaoReserva, {
    titulo: string; descricao: (r: ReservaAprovacao) => string;
    confirmar: string; enviando: string; sucesso: string; classe: string;
}> = {
    APROVAR: {
        titulo: "Aprovar reserva?",
        descricao: (r) => `A reserva será confirmada para ${r.solicitanteNome} e o período ficará bloqueado para novos agendamentos.`,
        confirmar: "Aprovar", enviando: "Aprovando...", sucesso: "Reserva aprovada.",
        classe: "bg-[#0b3a78] hover:bg-[#09305f]",
    },
    RECUSAR: {
        titulo: "Recusar reserva?",
        descricao: (r) => `${r.solicitanteNome} será informado(a) da recusa e o período continuará livre.`,
        confirmar: "Recusar", enviando: "Recusando...", sucesso: "Reserva recusada.",
        classe: "bg-red-600 hover:bg-red-700",
    },
    CANCELAR: {
        titulo: "Cancelar reserva aprovada?",
        descricao: () => "A reserva será cancelada e o período volta a ficar disponível.",
        confirmar: "Cancelar reserva", enviando: "Cancelando...", sucesso: "Reserva cancelada.",
        classe: "bg-red-600 hover:bg-red-700",
    },
};

function Conteudo({ alvo, onClose, onConcluida }: { alvo: AlvoAcao; onClose: () => void; onConcluida: () => void }) {
    const { reserva: r, acao } = alvo;
    const cfg = CONFIG[acao];
    const [motivo, setMotivo] = useState("");
    const [erroMotivo, setErroMotivo] = useState<string | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    async function confirmar() {
        if (acao === "RECUSAR" && !motivo.trim()) {
            setErroMotivo("Informe o motivo da recusa.");
            return;
        }

        setEnviando(true);
        setErro(null);
        try {
            await executarAcaoReserva(r, acao, motivo);
            toast.success(cfg.sucesso);
            onConcluida();
        } catch (e) {
            setErro(e instanceof ApiError ? e.message : ERRO_CONEXAO);
        } finally {
            setEnviando(false);
        }
    }

    if (acao === "CANCELAR") {
        const Icone = ICON_BY_TYPE[r.tipo];
        const recurso = r.tipo === "SALA" ? "a sala" : "o dispositivo";

        return (
            <>
                <button
                    type="button"
                    onClick={onClose}
                    disabled={enviando}
                    aria-label="Fechar formulário"
                    className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer disabled:cursor-not-allowed items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                >
                    <CircleX className="h-[30px] w-[30px]" strokeWidth={2.4} />
                </button>

                <DialogHeader className="pr-8 text-left">
                    <DialogTitle className="text-3xl leading-tight font-bold text-[#00064F] sm:text-4xl">
                        Cancelar reserva
                    </DialogTitle>
                    <DialogDescription className="text-base text-[#1A1A1A]">
                        Reserva de {r.solicitanteNome}
                    </DialogDescription>
                </DialogHeader>

                <div className="rounded-2xl bg-[#F4F5F8] p-4 sm:px-9 sm:py-5">
                    <div className="flex items-center gap-4">
                        <span
                            aria-hidden
                            className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-[#00064F] text-white"
                        >
                            <Icone className="size-7" />
                        </span>

                        <div className="min-w-0">
                            <p className="truncate text-lg font-semibold text-[#00064F] sm:text-xl">{r.recurso}</p>
                            <p className="text-sm font-medium text-[#9A9CA6]">
                                {formatarPeriodo(r.inicio, r.fim)}
                                {r.quantidade !== null && ` . ${r.quantidade} ${r.quantidade === 1 ? "unidade" : "unidades"}`}
                            </p>
                        </div>
                    </div>

                    <p className="mt-3 text-sm font-medium text-[#9A9CA6]">
                        {descreverSolicitante(r)}
                    </p>
                </div>

                <div className="flex items-center gap-3 rounded-2xl bg-[#E8ECF7] px-5 py-4 text-sm text-[#0B1F33]">
                    <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                    <p>O usuário não poderá usar {recurso} na data escolhida</p>
                </div>

                {erro && (
                    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
                        {erro}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3 sm:gap-5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={enviando}
                        className="h-12 cursor-pointer rounded-xl border border-[#00064F] bg-white text-base font-semibold text-[#00064F] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={confirmar}
                        disabled={enviando}
                        aria-busy={enviando}
                        className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#003078] text-base font-semibold text-white hover:bg-[#00307A]/90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {enviando && <Loader2 aria-hidden className="size-4 animate-spin" />}
                        {enviando ? "Salvando..." : "Salvar alterações"}
                    </button>
                </div>
            </>
        );
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>{cfg.titulo}</DialogTitle>
                <DialogDescription>{cfg.descricao(r)}</DialogDescription>
            </DialogHeader>

            <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 rounded-xl bg-[#f4f4fb] p-4 text-sm">
                <dt className="text-slate-500">Recurso</dt>
                <dd className="font-medium">{r.recurso} ({ROTULO_TIPO[r.tipo]})</dd>
                {r.quantidade !== null && (<><dt className="text-slate-500">Quantidade</dt><dd className="font-medium">{r.quantidade}</dd></>)}
                <dt className="text-slate-500">Período</dt>
                <dd className="font-medium">{formatarPeriodo(r.inicio, r.fim)}</dd>
                <dt className="text-slate-500">Solicitante</dt>
                <dd className="font-medium">{[r.solicitanteNome, r.solicitanteCargo].filter(Boolean).join(" · ")}</dd>
                <dt className="text-slate-500">Finalidade</dt>
                <dd className="font-medium">{r.finalidade ?? "Não informada"}</dd>
            </dl>

            {acao === "RECUSAR" && (
                <div className="space-y-2">
                    <label htmlFor="motivo" className="block text-sm font-semibold">Motivo da recusa</label>
                    <textarea
                        id="motivo" rows={3} maxLength={500} value={motivo} disabled={enviando}
                        onChange={(e) => { setMotivo(e.target.value); setErroMotivo(null); }}
                        aria-invalid={!!erroMotivo} aria-describedby={erroMotivo ? "motivo-erro" : undefined}
                        placeholder="Explique ao solicitante por que a reserva foi recusada"
                        className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                            erroMotivo ? "border-red-600 bg-red-50 focus:ring-red-300" : "border-[#2a2275] bg-[#f6f5fc] focus:ring-[#0b3a78]/40"
                        }`}
                    />
                    {erroMotivo && <p id="motivo-erro" role="alert" className="text-sm text-red-600">{erroMotivo}</p>}
                </div>
            )}

            {erro && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{erro}</p>}

            <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={onClose} disabled={enviando}
                        className="h-11 cursor-pointer disabled:cursor-not-allowed rounded-xl border border-[#2a2275] bg-white text-sm font-semibold text-[#00004D] hover:bg-slate-50 disabled:opacity-60">
                    Voltar
                </button>
                <button type="button" onClick={confirmar} disabled={enviando}
                        className={`h-11 cursor-pointer disabled:cursor-not-allowed rounded-xl text-sm font-semibold text-white disabled:opacity-60 ${cfg.classe}`}>
                    {enviando ? cfg.enviando : cfg.confirmar}
                </button>
            </div>
        </>
    );
}

export function AcaoReservaDialog({ alvo, onClose, onConcluida }: {
    alvo: AlvoAcao | null; onClose: () => void; onConcluida: () => void;
}) {
    return (
        <Dialog open={!!alvo} onOpenChange={(aberto) => !aberto && onClose()}>
            <DialogContent
                showCloseButton={alvo?.acao !== "CANCELAR"}
                className={alvo?.acao === "CANCELAR"
                    ? `max-h-[90dvh] gap-6 overflow-y-auto rounded-3xl bg-[#FFF] p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10 ${SCROLL}`
                    : "space-y-1 bg-white text-[#151520] ring-1 ring-black/10 sm:max-w-md"}
            >
                {alvo && (
                    <Conteudo key={`${alvo.reserva.id}-${alvo.acao}`} alvo={alvo} onClose={onClose} onConcluida={onConcluida} />
                )}
            </DialogContent>
        </Dialog>
    );
}
