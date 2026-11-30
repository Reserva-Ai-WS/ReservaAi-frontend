"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";


import { listarSalas, removerSala } from "./api";
import type { RoomResponse } from "./types";

import { type DeviceRole } from "@/lib/auth/device.permission";
import { Aviso } from "@/components/base/Aviso";
import { CampoSelect } from "@/components/form/CampoSelect";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";

interface RemoverSalaDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onRemoved?: () => void;
    role: DeviceRole;
}

export function RemoverSalaDialog({
                                      open,
                                      onOpenChange,
                                      onRemoved,
                                      role,
                                  }: RemoverSalaDialogProps) {
    const canManageRooms = role === "WEG";

    const [rooms, setRooms] = useState<RoomResponse[] | null>(null);
    const [roomId, setRoomId] = useState("");
    const [saving, setSaving] = useState(false);

    const loading = rooms === null;

    useEffect(() => {
        if (!open || !canManageRooms) return;

        listarSalas()
            .then(setRooms)
            .catch((error) => {
                setRooms([]);
                toast.error(
                    error instanceof Error
                        ? error.message
                        : "Erro ao carregar as salas."
                );
            });
    }, [open, canManageRooms]);

    function resetForm() {
        setRooms(null);
        setRoomId("");
    }

    function closeDialog() {
        if (saving) return;

        resetForm();
        onOpenChange(false);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canManageRooms) {
            toast.error("Seu perfil não tem permissão para remover salas.");
            return;
        }

        if (!roomId) {
            toast.error("Selecione a sala que deseja remover.");
            return;
        }

        setSaving(true);

        try {
            await removerSala(roomId);

            toast.success("Sala removida com sucesso!");

            resetForm();
            onOpenChange(false);
            onRemoved?.();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Erro ao remover a sala."
            );
        } finally {
            setSaving(false);
        }
    }

    if (!canManageRooms) {
        return null;
    }

    return (
        <ModalBase
            aberto={open}
            onFechar={closeDialog}
            titulo="Remover sala"
            subtitulo="WEG - Salas"
            tamanho="grande"
            bloqueado={saving}
            onSubmit={handleSubmit}
        >
            <div className="space-y-[18px]">
                <CampoSelect
                    id="room-remove-select"
                    rotulo="Sala"
                    tamanho="grande"
                    placeholder={loading ? "Carregando salas..." : "Selecione"}
                    value={roomId}
                    disabled={saving || loading}
                    onChange={(event) => setRoomId(event.target.value)}
                    opcoes={(rooms ?? []).map((room) => ({
                        valor: room.id,
                        rotulo: `${room.location} (${room.capacity} pessoas)`,
                    }))}
                />

                <Aviso>
                    A sala removida deixará de aparecer para
                    reserva para todos os usuários
                </Aviso>
            </div>

            <RodapeModal
                tamanho="grande"
                onCancelar={closeDialog}
                textoConfirmar="Remover sala"
                carregando={saving}
                textoCarregando="Removendo..."
                confirmarDesabilitado={!roomId}
            />
        </ModalBase>
    );
}
