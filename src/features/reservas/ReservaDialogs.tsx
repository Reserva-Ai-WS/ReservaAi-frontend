"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "./StatusBadge";
import type { Reserva } from "./types";
import { SEGMENTO_API, ehSala, formatarDataHora, lerProblema, mensagemDe, rotuloTipo } from "./utils";

const CONTEUDO = "bg-white text-[#151520] ring-1 ring-black/10 sm:max-w-md";

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
    return (
        <>
            <dt className="text-slate-500">{rotulo}</dt>
            <dd className="font-medium">{children}</dd>
        </>
    );
}

export function DetalhesDialog({ reserva, onClose }: { reserva: Reserva | null; onClose: () => void }) {
    return (
        <Dialog open={!!reserva} onOpenChange={(aberto) => !aberto && onClose()}>
            <DialogContent className={CONTEUDO}>
                {reserva && (
                    <>
                        <DialogHeader>
                            <DialogTitle>{reserva.nome}</DialogTitle>
                            <DialogDescription>{reserva.item}</DialogDescription>
                        </DialogHeader>

                        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 text-sm">
                            <Linha rotulo="Status"><StatusBadge status={reserva.status} /></Linha>
                            <Linha rotulo="Tipo">{rotuloTipo(reserva)}</Linha>
                            {reserva.quantidade !== null && <Linha rotulo="Quantidade">{reserva.quantidade}</Linha>}
                            <Linha rotulo="Solicitada em">{formatarDataHora(reserva.solicitadaEm)}</Linha>
                            <Linha rotulo="Período de uso">
                                {formatarDataHora(reserva.inicio)} até {formatarDataHora(reserva.fim)}
                            </Linha>
                            <Linha rotulo="Finalidade">{reserva.finalidade ?? "Não informada"}</Linha>
                            {reserva.status === "RECUSADA" && (
                                <Linha rotulo="Motivo da recusa">{reserva.motivoRecusa ?? "Não informado"}</Linha>
                            )}
                        </dl>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

export function CancelarDialog({
                                   reserva, onClose, onCancelada,
                               }: { reserva: Reserva | null; onClose: () => void; onCancelada: () => void }) {
    const [enviando, setEnviando] = useState(false);

    async function confirmar() {
        if (!reserva) return;
        setEnviando(true);
        try {
            const res = await fetch(`/api/reservas/${SEGMENTO_API[reserva.tipo]}/${encodeURIComponent(reserva.id)}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                toast.error(mensagemDe(await lerProblema(res), "Não foi possível cancelar a reserva."));
                return;
            }
            toast.success("Reserva cancelada.");
            onCancelada();
        } catch {
            toast.error("Não foi possível conectar ao servidor.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <Dialog open={!!reserva} onOpenChange={(aberto) => !aberto && !enviando && onClose()}>
            <DialogContent className={CONTEUDO}>
                {reserva && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Cancelar reserva?</DialogTitle>
                            <DialogDescription>
                                {reserva.nome}, de {formatarDataHora(reserva.inicio)} até {formatarDataHora(reserva.fim)}.{" "}
                                {ehSala(reserva)
                                    ? "A sala volta a ficar disponível para esse período."
                                    : "A quantidade reservada volta para o estoque."}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={onClose} disabled={enviando}>Manter reserva</Button>
                            <Button className="bg-red-600 text-white hover:bg-red-700" onClick={confirmar} disabled={enviando}>
                                {enviando ? "Cancelando..." : "Cancelar reserva"}
                            </Button>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
