"use client";

import { useState } from "react";
import { toast } from "sonner";
import { DoorOpen, Headphones, Laptop, Tablet } from "lucide-react";

import type { Reserva, TipoReserva } from "./types";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { cancelarReserva } from "./api";
import { formatarDataHora } from "./utils";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";

export { cancelarReserva };

export const ICON_BY_TYPE: Record<TipoReserva, typeof DoorOpen> = {
    SALA: DoorOpen,
    TABLET: Tablet,
    NOTEBOOK: Laptop,
    HEADPHONE: Headphones,
};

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

export function CancelarReservaDialog({ reserva, onClose, onCancelada, subtitle }: CancelarReservaDialogProps) {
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

    const Icon = reserva ? ICON_BY_TYPE[reserva.tipo] : null;

    return (
        <ModalBase
            aberto={!!reserva}
            onFechar={closeDialog}
            titulo="Cancelar reserva"
            subtitulo={subtitle ?? "Tem certeza de que deseja cancelar esta reserva?"}
            bloqueado={saving}
        >
            {reserva && Icon && (
                <>
                    <div className="rounded-2xl bg-[#F4F5F8] p-4 sm:px-9 sm:py-5">
                        <div className="flex items-center gap-4">
                            <span
                                aria-hidden
                                className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-[#00064F] text-white"
                            >
                                <Icon className="size-7" />
                            </span>

                            <div className="min-w-0">
                                <p className="truncate text-lg font-semibold text-[#00064F] sm:text-xl">
                                    {reserva.nome}
                                </p>
                                <p className="text-sm font-medium text-[#9A9CA6]">{descricao(reserva)}</p>
                            </div>
                        </div>

                        {reserva.finalidade && (
                            <p className="mt-3 text-sm font-medium text-[#9A9CA6]">{reserva.finalidade}</p>
                        )}
                    </div>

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
