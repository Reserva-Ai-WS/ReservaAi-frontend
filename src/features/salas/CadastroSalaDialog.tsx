"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { cadastrarSala } from "./api";

import { type DeviceRole } from "@/lib/auth/device.permission";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";

interface CadastroSalaDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated?: () => void;
    role: DeviceRole;
}

export function CadastroSalaDialog({
                                       open,
                                       onOpenChange,
                                       onCreated,
                                       role,
                                   }: CadastroSalaDialogProps) {
    const canManageRooms = role === "WEG";

    const [location, setLocation] = useState("");
    const [capacity, setCapacity] = useState("");
    const [saving, setSaving] = useState(false);

    const capacityNumber = Number(capacity);
    const isFormValid =
        location.trim().length > 0 &&
        capacity.trim() !== "" &&
        Number.isInteger(capacityNumber) &&
        capacityNumber > 0;

    function resetForm() {
        setLocation("");
        setCapacity("");
    }

    function closeDialog() {
        if (saving) return;

        resetForm();
        onOpenChange(false);
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!canManageRooms) {
            toast.error(
                "Seu perfil não tem permissão para cadastrar salas."
            );
            return;
        }

        const trimmedLocation = location.trim();

        if (!trimmedLocation) {
            toast.error("Informe a sala.");
            return;
        }

        if (!Number.isInteger(capacityNumber) || capacityNumber <= 0) {
            toast.error("Informe uma capacidade maior que zero.");
            return;
        }

        setSaving(true);

        try {
            await cadastrarSala({
                capacity: capacityNumber,
                location: trimmedLocation,
            });

            toast.success("Sala cadastrada com sucesso!");

            resetForm();
            onOpenChange(false);
            onCreated?.();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Erro ao cadastrar a sala."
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
                            Cadastrar sala
                        </DialogTitle>

                        <DialogDescription className="mt-2 font-[family-name:var(--font-poppins)] text-[16px] leading-5 text-[#171721]">
                            WEG - Salas
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-[18px]">
                        <div className="space-y-[7px]">
                            <label
                                htmlFor="room-name-input"
                                className="block font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]"
                            >
                                Sala
                            </label>

                            <input
                                id="room-name-input"
                                type="text"
                                placeholder="Ex.: Sala de Conectividade"
                                value={location}
                                disabled={saving}
                                onChange={(event) => setLocation(event.target.value)}
                                className="h-[55px] w-full rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none placeholder:text-[#979797] focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                            />
                        </div>

                        <div className="space-y-[7px]">
                            <label
                                htmlFor="room-capacity-input"
                                className="block font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]"
                            >
                                Capacidade
                            </label>

                            <input
                                id="room-capacity-input"
                                type="number"
                                min={1}
                                step={1}
                                placeholder="Ex.: 30"
                                value={capacity}
                                disabled={saving}
                                onChange={(event) => setCapacity(event.target.value)}
                                className="h-[55px] w-full rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none placeholder:text-[#979797] focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                            />
                        </div>

                        <Aviso>
                            Qualquer usuário poderá reservar essa sala
                            caso esteja disponível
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
                            disabled={!isFormValid}
                            carregando={saving}
                            textoCarregando="Cadastrando..."
                            className="flex-1"
                        >
                            Salvar alterações
                        </Botao>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}