"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";
import { IconeRecurso } from "@/components/card/IconeRecurso";
import { CardResumo } from "@/components/card/CardResumo";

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
        <ModalBase
            aberto={reserva !== null}
            onFechar={() => handleOpenChange(false)}
            titulo="Aprovar reserva"
            subtitulo="Reserva - Aprovação"
            bloqueado={loading}
        >
            {reserva && (
                <div className="mt-4 space-y-5">
                    <CardResumo
                        icone={<IconeRecurso tipo="SALA" />}
                        titulo={reserva.roomName}
                        subtitulo={`${formatDate(reserva.startAt)} · ${formatTime(reserva.startAt)} às ${formatTime(reserva.endAt)}`}
                        detalhe={`${reserva.requesterName} · ${reserva.requesterRole} · ${reserva.purpose}`}
                    />

                    <Aviso>O usuário poderá usar a sala na data escolhida</Aviso>

                    {error && (
                        <MensagemErro>{error}</MensagemErro>
                    )}

                    <RodapeModal
                        onCancelar={() => handleOpenChange(false)}
                        textoConfirmar="Aprovar"
                        onConfirmar={confirm}
                        carregando={loading}
                        textoCarregando="Aprovando..."
                    />
                </div>
            )}
        </ModalBase>
    );
}