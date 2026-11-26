"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { listarSalas, removerSala } from "./api";
import type { RoomResponse } from "./types";

import { type DeviceRole } from "@/lib/auth/device.permission";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";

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
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) {
                    closeDialog();
                }
            }}
        >
            <DialogContent
                showCloseButton={false}
                className="w-[calc(100%-24px)] max-w-[646px] gap-0 rounded-[34px] border-0 bg-white p-0 font-[family-name:var(--font-poppins)] text-[#171721] shadow-none outline-none ring-0 sm:max-w-[646px]"
                onInteractOutside={(event) => {
                    if (saving) event.preventDefault();
                }}
                onEscapeKeyDown={(event) => {
                    if (saving) event.preventDefault();
                }}
            >
                <form
                    onSubmit={handleSubmit}
                    className="relative px-6 pb-7 pt-9 sm:px-[50px] sm:pb-[50px] sm:pt-[38px]"
                >
                    <BotaoFechar onClick={closeDialog} disabled={saving} />

                    <DialogHeader className="mb-[39px] gap-0 pr-9 text-left">
                        <DialogTitle className="font-[family-name:var(--font-poppins)] text-[27px] font-bold leading-tight tracking-[-0.7px] text-[#080b59] sm:text-[32px]">
                            Remover sala
                        </DialogTitle>

                        <DialogDescription className="mt-2 font-[family-name:var(--font-poppins)] text-[16px] leading-5 text-[#171721]">
                            WEG - Salas
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-[18px]">
                        <div className="space-y-[7px]">
                            <label
                                htmlFor="room-remove-select"
                                className="block font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]"
                            >
                                Sala
                            </label>

                            <select
                                id="room-remove-select"
                                value={roomId}
                                disabled={saving || loading}
                                onChange={(event) => setRoomId(event.target.value)}
                                className="h-[55px] w-full cursor-pointer disabled:cursor-not-allowed appearance-none rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] pr-12 font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                                style={{
                                    backgroundImage:
                                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%230b0b0b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                                    backgroundPosition: "right 22px center",
                                    backgroundRepeat: "no-repeat",
                                }}
                            >
                                <option value="" disabled>
                                    {loading ? "Carregando salas..." : "Selecione"}
                                </option>

                                {(rooms ?? []).map((room) => (
                                    <option key={room.id} value={room.id}>
                                        {room.location} ({room.capacity} pessoas)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <Aviso>
                            A sala removida deixará de aparecer para
                            reserva para todos os usuários
                        </Aviso>
                    </div>

                    <div className="mt-5 flex flex-col-reverse gap-3 sm:mt-[19px] sm:flex-row sm:gap-[23px]">
                        <Botao
                            variante="secundario"
                            tamanho="grande"
                            disabled={saving}
                            onClick={closeDialog}
                            className="flex-1"
                        >
                            Cancelar
                        </Botao>

                        <Botao
                            type="submit"
                            tamanho="grande"
                            disabled={!roomId}
                            carregando={saving}
                            textoCarregando="Removendo..."
                            className="flex-1"
                        >
                            Remover sala
                        </Botao>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
