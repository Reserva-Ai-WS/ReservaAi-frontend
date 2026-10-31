"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CircleX, Info } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { roomsApi, type RoomResponse } from "./RoomsAPI";

import { type DeviceRole } from "@/lib/auth/device.permission";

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

    // null = ainda carregando; a lista é buscada de novo a cada abertura
    const [rooms, setRooms] = useState<RoomResponse[] | null>(null);
    const [roomId, setRoomId] = useState("");
    const [saving, setSaving] = useState(false);

    const loading = rooms === null;

    useEffect(() => {
        if (!open || !canManageRooms) return;

        roomsApi
            .list()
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
            await roomsApi.remove(roomId);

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
                    <button
                        type="button"
                        onClick={closeDialog}
                        disabled={saving}
                        aria-label="Fechar formulário"
                        className="absolute right-6 cursor-pointer disabled:cursor-not-allowed top-6 flex h-[30px] w-[30px] items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                    >
                        <CircleX
                            className="h-[30px] w-[30px]"
                            strokeWidth={2.4}
                        />
                    </button>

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

                        <div className="flex min-h-[59px] items-center gap-3 rounded-[15px] bg-[#e8eef9] px-[17px] py-[12px] text-[#18314b]">
                            <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />

                            <p className="font-[family-name:var(--font-poppins)] text-[14px] leading-[18px]">
                                A sala removida deixará de aparecer para
                                reserva para todos os usuários
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-col-reverse gap-3 sm:mt-[19px] sm:flex-row sm:gap-[23px]">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={closeDialog}
                            className="h-[55px] flex-1 rounded-[13px] cursor-pointer border border-[#272477] bg-white font-[family-name:var(--font-poppins)] text-[18px] font-semibold text-[#080b59] shadow-none hover:bg-[#f7f7fb] hover:text-[#080b59]"
                        >
                            Cancelar
                        </Button>

                        <Button
                            type="submit"
                            disabled={saving || !roomId}
                            className="h-[55px] flex-1 rounded-[13px] cursor-pointer bg-[#073780] font-[family-name:var(--font-poppins)] text-[17px] font-semibold text-white shadow-none hover:bg-[#052b66]"
                        >
                            {saving ? "Removendo..." : "Remover sala"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
