"use client";

import { SCROLL } from "@/lib/scrollbar";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleX, DoorOpen, Info } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { lerProblema, mensagemDe } from "@/lib/problem";

/* ------------------------------------------------------------------ */
/* Types — map your own reservation type into this shape               */
/* ------------------------------------------------------------------ */

export interface ReservaAprovacao {
    id: string;
    roomName: string; // "Sala de Conectividade"
    startAt: string; // ISO instant
    endAt: string; // ISO instant
    requesterName: string; // "Ana Paula Souza"
    requesterRole: string; // already a label, e.g. "Docente"
    purpose: string; // "Aula prática"
}

// Must match the backend enum Decision (check the real value)
const DECISION_APPROVED = "APPROVED";

/* ------------------------------------------------------------------ */
/* Service — PATCH /api/reservas/salas/{id}/aprovacao                  */
/* ------------------------------------------------------------------ */

async function approveReservation(id: string, stage: string): Promise<void> {
    const res = await fetch(`/api/reservas/salas/${encodeURIComponent(id)}/aprovacao`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage, decision: DECISION_APPROVED }),
    });

    if (res.ok) return;

    const problem = await lerProblema(res); // RFC 7807
    throw new Error(mensagemDe(problem, "Não foi possível aprovar a reserva."));
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface Props {
    /** Selected reservation. `null` = modal closed. */
    reserva: ReservaAprovacao | null;
    /** Approval stage sent to the backend (enum ApprovalStage, e.g. the stage of the logged approver). */
    stage: string;
    onClose: () => void;
}

export function ModalAprovarReserva({ reserva, stage, onClose }: Props) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function handleOpenChange(open: boolean) {
        if (open || loading) return; // does not close while submitting
        setError(null);
        onClose();
    }

    async function confirm() {
        if (!reserva || loading) return;
        setLoading(true);
        setError(null);
        try {
            await approveReservation(reserva.id, stage);
            toast.success("Reserva aprovada com sucesso.");
            router.refresh(); // updates the list without a full reload
            onClose();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erro inesperado.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog open={reserva !== null} onOpenChange={handleOpenChange}>
            <DialogContent
                showCloseButton={false}
                className={`max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10 ${SCROLL}`}
            >
                <DialogClose asChild>
                    <button
                        type="button"
                        aria-label="Fechar"
                        disabled={loading}
                        className="absolute right-5 top-5 rounded-full text-[#0b0b5e] hover:opacity-70 disabled:opacity-50"
                    >
                        <CircleX className="size-9" />
                    </button>
                </DialogClose>

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Aprovar reserva</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Reserva - Aprovação</DialogDescription>

                {reserva && (
                    <div className="mt-4 space-y-5">
                        {/* Reservation card */}
                        <div className="rounded-2xl bg-[#f5f6f8] p-4 sm:px-6 sm:py-5">
                            <div className="flex items-center gap-4">
                                <span
                                    aria-hidden="true"
                                    className="grid size-14 flex-none place-items-center rounded-lg bg-[#06065a] text-white"
                                >
                                    <DoorOpen className="size-8" />
                                </span>
                                <div className="min-w-0">
                                    <p className="break-words text-xl font-bold text-[#0b0b5e]">{reserva.roomName}</p>
                                    <p className="mt-0.5 text-sm font-medium text-[#8a8f9c]">
                                        {formatDate(reserva.startAt)} · {formatTime(reserva.startAt)} às{" "}
                                        {formatTime(reserva.endAt)}
                                    </p>
                                </div>
                            </div>
                            <p className="mt-3 break-words text-sm text-[#8a8f9c]">
                                {reserva.requesterName} · {reserva.requesterRole} · {reserva.purpose}
                            </p>
                        </div>

                        {/* Notice */}
                        <div className="flex items-start gap-3 rounded-xl bg-[#e8edf8] p-4 text-[15px] leading-snug">
                            <Info className="mt-0.5 size-5 shrink-0 fill-[#102e45] text-[#e8eef9]" />
                            <p>O usuário poderá usar a sala na data escolhida</p>
                        </div>

                        {error && (
                            <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
                                {error}
                            </p>
                        )}

                        {/* Actions */}
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => handleOpenChange(false)}
                                disabled={loading}
                                className="h-12 rounded-xl border border-[#2a2275] bg-white text-base font-semibold text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-60"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={confirm}
                                disabled={loading}
                                aria-busy={loading}
                                className="h-12 rounded-xl bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60"
                            >
                                {loading ? "Aprovando..." : "Aprovar"}
                            </button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}