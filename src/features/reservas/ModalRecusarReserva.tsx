"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { CampoTexto } from "@/components/form/CampoTexto";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";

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
        <ModalBase
            aberto={reservationId !== null}
            onFechar={() => handleOpenChange(false)}
            titulo="Recusar reserva"
            subtitulo="WEG - Salas"
            bloqueado={loading}
        >
            <form onSubmit={submit} noValidate className="mt-6 space-y-5">
                <CampoTexto
                    id="reason"
                    rotulo="Descrição da recusa"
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
                    erro={fieldError}
                />

                <Aviso>O usuário será notificado informando a descrição do motivo da recusa</Aviso>

                {error && <MensagemErro>{error}</MensagemErro>}

                <RodapeModal
                    onCancelar={() => handleOpenChange(false)}
                    textoConfirmar="Recusar"
                    carregando={loading}
                    textoCarregando="Recusando..."
                />
            </form>
        </ModalBase>
    );
}
