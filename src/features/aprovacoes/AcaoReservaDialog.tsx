"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SCROLL } from "@/lib/scrollbar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ICON_BY_TYPE } from "@/features/reservas/CancelarReserva";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { executarAcaoReserva } from "./acao";
import type { AcaoReserva, ReservaAprovacao } from "./types";
import { ROTULO_TIPO, descreverSolicitante, formatarPeriodo } from "./utils";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao, type VarianteBotao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";

export interface AlvoAcao {
    reserva: ReservaAprovacao;
    acao: AcaoReserva;
}

const CONFIG: Record<AcaoReserva, {
    titulo: string; descricao: (r: ReservaAprovacao) => string;
    confirmar: string; enviando: string; sucesso: string; variante: VarianteBotao;
}> = {
    APROVAR: {
        titulo: "Aprovar reserva?",
        descricao: (r) => `A reserva será confirmada para ${r.solicitanteNome} e o período ficará bloqueado para novos agendamentos.`,
        confirmar: "Aprovar", enviando: "Aprovando...", sucesso: "Reserva aprovada.",
        variante: "primario",
    },
    RECUSAR: {
        titulo: "Recusar reserva?",
        descricao: (r) => `${r.solicitanteNome} será informado(a) da recusa e o período continuará livre.`,
        confirmar: "Recusar", enviando: "Recusando...", sucesso: "Reserva recusada.",
        variante: "perigo",
    },
    CANCELAR: {
        titulo: "Cancelar reserva aprovada?",
        descricao: () => "A reserva será cancelada e o período volta a ficar disponível.",
        confirmar: "Cancelar reserva", enviando: "Cancelando...", sucesso: "Reserva cancelada.",
        variante: "perigo",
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
                <BotaoFechar onClick={onClose} disabled={enviando} />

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

                <Aviso>O usuário não poderá usar {recurso} na data escolhida</Aviso>

                {erro && (
                    <MensagemErro>{erro}</MensagemErro>
                )}

                <div className="grid grid-cols-2 gap-3 sm:gap-5">
                    <Botao variante="secundario" disabled={enviando} onClick={onClose}>Cancelar</Botao>
                    <Botao
                        onClick={confirmar}
                        carregando={enviando}
                        textoCarregando="Salvando..."
                    >
                        Salvar alterações
                    </Botao>
                </div>
            </>
        );
    }

    return (
        <>
            <BotaoFechar onClick={onClose} disabled={enviando} />

            <DialogHeader className="pr-8">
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

            {erro && <MensagemErro>{erro}</MensagemErro>}

            <div className="grid grid-cols-2 gap-3">
                <Botao variante="secundario" disabled={enviando} onClick={onClose} className="h-11">Voltar</Botao>
                <Botao variante={cfg.variante} onClick={confirmar} carregando={enviando} textoCarregando={cfg.enviando} className="h-11">
                    {cfg.confirmar}
                </Botao>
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
                showCloseButton={false}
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
