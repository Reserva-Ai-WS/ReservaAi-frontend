"use client";

import { SCROLL } from "@/lib/scrollbar";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleX, Info } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Campo, classeCampo } from "@/components/form/Campo";
import { lerProblema, mensagemDe } from "@/lib/problem";

// Must match the backend enum Decision (check the real value: REJECTED, REFUSED, DENIED...)
const DECISION_REJECTED = "REJECTED";

/* ------------------------------------------------------------------ */
/* Service — PATCH /api/reservas/salas/{id}/aprovacao                  */
/* ------------------------------------------------------------------ */

async function rejectReservation(id: string, stage: string, rejectionReason: string): Promise<void> {
    const res = await fetch(`/api/reservas/salas/${encodeURIComponent(id)}/aprovacao`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            stage,
            decision: DECISION_REJECTED,
            rejectionReason,
            reason: rejectionReason,
        }),
    });

    if (res.ok) return;

    const problem = await lerProblema(res); // RFC 7807
    throw new Error(mensagemDe(problem, "Não foi possível recusar a reserva."));
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface Props {
    /** Id of the reservation being refused. `null` = modal closed. */
    reservationId: string | null;
    /** Approval stage sent to the backend (enum ApprovalStage). */
    stage: string;
    onClose: () => void;
}

export function ModalRecusarReserva({ reservationId, stage, onClose }: Props) {
    const router = useRouter();
    const [reason, setReason] = useState("");
    const [fieldError, setFieldError] = useState<string | undefined>();
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    function reset() {
        setReason("");
        setFieldError(undefined);
        setError(null);
    }

    function handleOpenChange(open: boolean) {
        if (open || loading) return; // does not close while submitting
        reset();
        onClose();
    }

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!reservationId || loading) return;
        setError(null);

        const trimmed = reason.trim();
        if (!trimmed) {
            setFieldError("Informe o motivo da recusa.");
            return;
        }

        setLoading(true);
        try {
            await rejectReservation(reservationId, stage, trimmed);
            toast.success("Reserva recusada. O usuário será notificado.");
            router.refresh(); // updates the list without a full reload
            reset();
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Erro inesperado.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog open={reservationId !== null} onOpenChange={handleOpenChange}>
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

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Recusar reserva</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">WEG - Salas</DialogDescription>

                <form onSubmit={submit} noValidate className="mt-6 space-y-5">
                    <Campo id="reason" rotulo="Descrição da recusa" erro={fieldError}>
                        <input
                            id="reason"
                            value={reason}
                            disabled={loading}
                            maxLength={500}
                            autoComplete="off"
                            placeholder="Digite algo"
                            onChange={(e) => {
                                setReason(e.target.value);
                                setFieldError(undefined);
                                setError(null);
                            }}
                            aria-invalid={!!fieldError}
                            aria-describedby={fieldError ? "reason-erro" : undefined}
                            className={classeCampo(fieldError)}
                        />
                    </Campo>

                    <div className="flex items-start gap-3 rounded-xl bg-[#e8edf8] p-4 text-[15px] leading-snug">
                        <Info className="mt-0.5 size-5 shrink-0 fill-[#102e45] text-[#e8eef9]" />
                        <p>O usuário será notificado informando a descrição do motivo da recusa</p>
                    </div>

                    {error && (
                        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
                            {error}
                        </p>
                    )}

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
                            type="submit"
                            disabled={loading}
                            aria-busy={loading}
                            className="h-12 rounded-xl bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60"
                        >
                            {loading ? "Recusando..." : "Recusar"}
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
