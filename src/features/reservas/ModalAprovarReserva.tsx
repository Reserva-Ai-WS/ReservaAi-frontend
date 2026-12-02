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

export interface ReservaAprovacao {
    id: string;
    roomName: string;
    startAt: string;
    endAt: string;
    requesterName: string;
    requesterRole: string;
    purpose: string;
}

const DECISION_APPROVED = "APPROVED";

async function approveReservation(id: string, stage: string): Promise<void> {
    const res = await fetch(`/api/reservas/salas/${encodeURIComponent(id)}/aprovacao`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage, decision: DECISION_APPROVED }),
    });

    if (res.ok) return;

    const problem = await lerProblema(res);
    throw new Error(mensagemDe(problem, "Não foi possível aprovar a reserva."));
}

const FUSO = "America/Sao_Paulo";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: FUSO });
const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO });

interface Props {
    reserva: ReservaAprovacao | null;
    stage: string;
    onClose: () => void;
}

export function ModalAprovarReserva({ reserva, stage, onClose }: Props) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function handleOpenChange(open: boolean) {
        if (open || loading) return;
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
            router.refresh();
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