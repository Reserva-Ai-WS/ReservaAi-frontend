"use client";

import { useState, type FormEvent } from "react";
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
import {RemoveDeviceCodeInput} from "@/features/dispositivos/RomoverCódigoInput";

import {
    removeDevices,
    type DeviceType,
} from "@/lib/api/device";

import {
    getAllowedDeviceTypes,
    type DeviceRole,
} from "@/lib/auth/device.permission";

interface RemoverDispositivosDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onRemoved?: () => void;
    token: string;
    role: DeviceRole;
}

const DEVICE_TYPES: {
    value: DeviceType;
    label: string;
}[] = [
    { value: "NOTEBOOK", label: "Notebook" },
    { value: "HEADPHONE", label: "Fone de ouvido" },
    { value: "TABLET", label: "Tablet" },
];

export function RemoverDispositivosDialog({
                                              open,
                                              onOpenChange,
                                              onRemoved,
                                              token,
                                              role,
                                          }: RemoverDispositivosDialogProps) {
    const isManager = role === "MANAGEMENT";
    const allowedDeviceTypes = getAllowedDeviceTypes(role);

    const visibleDeviceTypes = DEVICE_TYPES.filter((device) =>
        allowedDeviceTypes.includes(device.value)
    );

    const canManageDevices = visibleDeviceTypes.length > 0;

    const [type, setType] = useState<DeviceType | "">(
        isManager ? "TABLET" : ""
    );
    const [codes, setCodes] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);

    function resetForm() {
        setType(isManager ? "TABLET" : "");
        setCodes([]);
    }

    function closeDialog() {
        if (saving) return;

        resetForm();
        onOpenChange(false);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canManageDevices) {
            toast.error(
                "Seu perfil não tem permissão para remover dispositivos."
            );
            return;
        }

        if (!token.trim()) {
            toast.error("Faça login para continuar.");
            return;
        }

        if (!type) {
            toast.error("Selecione o tipo de dispositivo.");
            return;
        }

        if (!allowedDeviceTypes.includes(type)) {
            toast.error(
                "Você não tem permissão para remover esse dispositivo."
            );
            return;
        }

        const validCodes = [
            ...new Set(codes.map((code) => code.trim()).filter(Boolean)),
        ];

        if (validCodes.length === 0) {
            toast.error("Adicione pelo menos um código.");
            return;
        }

        setSaving(true);

        try {
            await removeDevices(token, type, validCodes);

            toast.success(
                "Dispositivos removidos com sucesso!"
            );

            resetForm();
            onOpenChange(false);
            onRemoved?.();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Erro ao remover os dispositivos."
            );
        } finally {
            setSaving(false);
        }
    }

    if (!canManageDevices) {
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
                className="w-[calc(100%-24px)] max-w-[646px] gap-0 rounded-[34px] border-0 bg-white p-0 font-[family-name:var(--font-poppins)] text-[#151520] shadow-none outline-none ring-0 sm:max-w-[646px]"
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
                        className="absolute right-6 top-6 flex h-[30px] w-[30px] items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                    >
                        <CircleX
                            className="h-[30px] w-[30px]"
                            strokeWidth={2.4}
                        />
                    </button>

                    <DialogHeader className="mb-[39px] gap-0 pr-9 text-left">
                        <DialogTitle className="font-[family-name:var(--font-poppins)] text-[27px] font-bold leading-tight tracking-[-0.7px] text-[#00004D] sm:text-[32px]">
                            {isManager
                                ? "Remover tablets"
                                : "Remover dispositivos"}
                        </DialogTitle>

                        <DialogDescription className="mt-2 font-[family-name:var(--font-poppins)] text-[16px] leading-5 text-[#171721]">
                            {isManager
                                ? "Senai - Dispositivos"
                                : "WEG - Dispositivos"}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-[18px]">
                        {!isManager && (
                            <div className="space-y-[7px]">
                                <label
                                    htmlFor="remove-device-type"
                                    className="block font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]"
                                >
                                    Tipo de dispositivo
                                </label>

                                <select
                                    id="remove-device-type"
                                    value={type}
                                    disabled={saving}
                                    required
                                    onChange={(event) =>
                                        setType(
                                            event.target.value as DeviceType | ""
                                        )
                                    }
                                    className="h-[55px] w-full appearance-none rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] pr-12 font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                                    style={{
                                        backgroundImage:
                                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%230b0b0b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                                        backgroundPosition: "right 22px center",
                                        backgroundRepeat: "no-repeat",
                                    }}
                                >
                                    <option value="">Selecione</option>

                                    {visibleDeviceTypes.map((device) => (
                                        <option
                                            key={device.value}
                                            value={device.value}
                                        >
                                            {device.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {isManager && (
                            <div className="space-y-[7px]">
                                <label className="block font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]">
                                    Tipo de dispositivo
                                </label>

                                <div className="flex h-[55px] items-center rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] font-[family-name:var(--font-poppins)] text-[16px]">
                                    Tablet
                                </div>
                            </div>
                        )}

                        <RemoveDeviceCodeInput
                            codes={codes}
                            onChange={setCodes}
                            disabled={saving}
                        />

                        <div className="flex min-h-[59px] items-center gap-3 rounded-[15px] bg-[#e8eef9] px-[17px] py-[12px] text-[#18314b]">
                            <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />

                            <p className="font-[family-name:var(--font-poppins)] text-[14px] leading-[18px]">
                                O usuário perde o acesso de reservar este
                                dispositivo.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-col-reverse gap-3 sm:mt-[19px] sm:flex-row sm:gap-[23px]">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={closeDialog}
                            className="h-[55px] flex-1 rounded-[13px] border border-[#272477] bg-white font-[family-name:var(--font-poppins)] text-[18px] font-semibold text-[#080b59] shadow-none hover:bg-[#f7f7fb] hover:text-[#080b59]"
                        >
                            Cancelar
                        </Button>

                        <Button
                            type="submit"
                            disabled={saving || codes.length === 0}
                            className="h-[55px] flex-1 rounded-[13px] bg-[#003078] font-[family-name:var(--font-poppins)] text-[17px] font-semibold text-white shadow-none hover:bg-[#052b66]"
                        >
                            {saving
                                ? "Removendo..."
                                : "Salvar alterações"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}