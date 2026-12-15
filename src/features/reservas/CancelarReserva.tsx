"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { Reserva } from "./types";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { cancelarReserva } from "./api";
import { formatarDataHora } from "./utils";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";
import { IconeRecurso } from "@/components/card/IconeRecurso";
import { CardResumo } from "@/components/card/CardResumo";

export { cancelarReserva };

const AVISO_SALA = "Ao cancelar, a sala voltará a ficar disponível para o período.";
const AVISO_DISPOSITIVO = "Ao cancelar, a quantidade será devolvida ao estoque disponível.";

function descricao(reserva: Reserva) {
    const periodo = `${formatarDataHora(reserva.inicio)} até ${formatarDataHora(reserva.fim)}`;
    if (reserva.quantidade === null) return periodo;
    return `${periodo} . ${reserva.quantidade} ${reserva.quantidade === 1 ? "unidade" : "unidades"}`;
}

interface CancelarReservaDialogProps {
    reserva: Reserva | null;
    onClose: () => void;
    onCancelada: () => void;
    subtitle?: string;
}

export function CancelarReservaDialog({ reserva: reservaAtual, onClose, onCancelada, subtitle }: CancelarReservaDialogProps) {
    const [reserva, setReserva] = useState(reservaAtual);
    if (reservaAtual && reservaAtual !== reserva) setReserva(reservaAtual);

    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    function closeDialog() {
        if (saving) return;
        setErrorMessage(null);
        onClose();
    }

    async function confirmar() {
        if (!reserva) return;
        setSaving(true);
        setErrorMessage(null);
        try {
            await cancelarReserva(reserva);
            toast.success("Reserva cancelada.");
            onCancelada();
        } catch (e) {
            setErrorMessage(e instanceof ApiError ? e.message : ERRO_CONEXAO);
        } finally {
            setSaving(false);
        }
    }


    return (
        <ModalBase
            aberto={!!reservaAtual}
            onFechar={closeDialog}
            titulo="Cancelar reserva"
            subtitulo={subtitle ?? "Tem certeza de que deseja cancelar esta reserva?"}
            bloqueado={saving}
        >
            {reserva && (
                <>
                    <CardResumo
                        icone={<IconeRecurso tipo={reserva.tipo} />}
                        titulo={reserva.nome}
                        subtitulo={descricao(reserva)}
                        detalhe={reserva.finalidade}
                    />

                    <Aviso>{reserva.tipo === "SALA" ? AVISO_SALA : AVISO_DISPOSITIVO}</Aviso>

                    {errorMessage && (
                        <MensagemErro>{errorMessage}</MensagemErro>
                    )}

                    <RodapeModal
                        textoCancelar="Voltar"
                        onCancelar={closeDialog}
                        textoConfirmar="Cancelar reserva"
                        onConfirmar={confirmar}
                        carregando={saving}
                        textoCarregando="Cancelando..."
                    />
                </>
            )}
        </ModalBase>
    );
}
