"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { SEGMENTO_API } from "@/features/reservas/utils";
import type { AcaoReserva, ReservaAprovacao } from "./types";
import { CAMINHO_ACAO, ROTULO_TIPO, formatarPeriodo } from "./utils";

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
            const res = await fetch(`/api/reservas/${SEGMENTO_API[r.tipo]}/${encodeURIComponent(r.id)}/${CAMINHO_ACAO[acao]}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(acao === "RECUSAR" ? { motivo: motivo.trim() } : {}),
            });
            if (!res.ok) {
                setErro(mensagemDe(await lerProblema(res), "Não foi possível concluir a ação."));
                return;
            }
            toast.success(cfg.sucesso);
            onConcluida();
        } catch {
            setErro("Não foi possível conectar ao servidor.");
        } finally {
            setEnviando(false);
        }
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
            <DialogContent className="space-y-1 bg-white text-[#151520] ring-1 ring-black/10 sm:max-w-md">
                {alvo && (
                    <Conteudo key={`${alvo.reserva.id}-${alvo.acao}`} alvo={alvo} onClose={onClose} onConcluida={onConcluida} />
                )}
            </DialogContent>
        </Dialog>
    );
}
