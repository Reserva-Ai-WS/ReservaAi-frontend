"use client";

import { useState, type FormEvent } from "react";
import { Check, CircleX, Info } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { RemoveDeviceCodeInput } from "@/features/dispositivos/RemoverCódigoInput";

import { updateDevicesAvailability } from "./api";
import type { DeviceType } from "./types";

import {
    getAllowedDeviceTypes,
    type DeviceRole,
} from "@/lib/auth/device.permission";

import { cn } from "@/lib/utils";

interface EditarDispositivosDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUpdated?: () => void;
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

const STATUS_OPTIONS = [
    { value: true, label: "Disponível", className: "bg-[#5fdc8f] text-[#0b0b5e]" },
    { value: false, label: "Indisponível", className: "bg-[#ee5648] text-white" },
];

interface FormErrors {
    type?: string;
    codes?: string;
    status?: string;
}

export function EditarDispositivosDialog({
                                             open,
                                             onOpenChange,
                                             onUpdated,
                                             role,
                                         }: EditarDispositivosDialogProps) {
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
    const [available, setAvailable] = useState<boolean | null>(null);
    const [errors, setErrors] = useState<FormErrors>({});
    const [saving, setSaving] = useState(false);

    function resetForm() {
        setType(isManager ? "TABLET" : "");
        setCodes([]);
        setAvailable(null);
        setErrors({});
    }

    function closeDialog() {
        if (saving) return;

        resetForm();
        onOpenChange(false);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canManageDevices) {
            toast.error("Seu perfil não tem permissão para alterar dispositivos.");
            return;
        }

        const deviceType: DeviceType | "" = isManager ? "TABLET" : type;
        const validCodes = [
            ...new Set(codes.map((code) => code.trim()).filter(Boolean)),
        ];

        const newErrors: FormErrors = {};
        if (!deviceType) newErrors.type = "Selecione o tipo de dispositivo.";
        if (validCodes.length === 0) newErrors.codes = "Adicione pelo menos um código.";
        if (available === null) newErrors.status = "Selecione o status.";

        if (!deviceType || available === null || validCodes.length === 0) {
            setErrors(newErrors);
            return;
        }

        if (!allowedDeviceTypes.includes(deviceType)) {
            toast.error("Você não tem permissão para alterar esse dispositivo.");
            return;
        }

        setSaving(true);

        try {
            await updateDevicesAvailability(deviceType, validCodes, available);

            toast.success("Dispositivos atualizados com sucesso!");

            resetForm();
            onOpenChange(false);
            onUpdated?.();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Erro ao alterar os dispositivos."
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
                className="max-h-[92vh] w-[calc(100%-24px)] max-w-[646px] gap-0 overflow-y-auto rounded-[34px] border-0 bg-white p-0 font-[family-name:var(--font-poppins)] text-[#151520] shadow-none outline-none ring-0 sm:max-w-[646px]"
                onInteractOutside={(event) => {
                    if (saving) event.preventDefault();
                }}
                onEscapeKeyDown={(event) => {
                    if (saving) event.preventDefault();
                }}
            >
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="relative px-6 pb-7 pt-9 sm:px-[50px] sm:pb-[50px] sm:pt-[38px]"
                >
                    <button
                        type="button"
                        onClick={closeDialog}
                        disabled={saving}
                        aria-label="Fechar formulário"
                        className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer disabled:cursor-not-allowed items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                    >
                        <CircleX className="h-[30px] w-[30px]" strokeWidth={2.4} />
                    </button>

                    <DialogHeader className="mb-[39px] gap-0 pr-9 text-left">
                        <DialogTitle className="font-[family-name:var(--font-poppins)] text-[27px] font-bold leading-tight tracking-[-0.7px] text-[#00004D] sm:text-[32px]">
                            {isManager ? "Alterar tablets" : "Alterar dispositivos"}
                        </DialogTitle>

                        <DialogDescription className="mt-2 font-[family-name:var(--font-poppins)] text-[16px] leading-5 text-[#171721]">
                            {isManager ? "Senai - Dispositivos" : "WEG - Dispositivos"}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-[18px]">
                        {!isManager && (
                            <div className="space-y-[7px]">
                                <label
                                    htmlFor="device-type"
                                    className="block font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]"
                                >
                                    Tipo de dispositivo
                                </label>

                                <select
                                    id="device-type"
                                    value={type}
                                    disabled={saving}
                                    aria-invalid={!!errors.type}
                                    onChange={(event) => {
                                        setType(event.target.value as DeviceType | "");
                                        setErrors((prev) => ({ ...prev, type: undefined }));
                                    }}
                                    className={cn(
                                        "h-[55px] w-full appearance-none rounded-[13px] cursor-pointer disabled:cursor-not-allowed border bg-[#f7f7fb] px-[25px] pr-12 font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60",
                                        errors.type ? "border-red-600 bg-red-50" : "border-[#272477]"
                                    )}
                                    style={{
                                        backgroundImage:
                                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%230b0b0b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                                        backgroundPosition: "right 22px center",
                                        backgroundRepeat: "no-repeat",
                                    }}
                                >
                                    <option value="" disabled>Selecione</option>

                                    {visibleDeviceTypes.map((device) => (
                                        <option key={device.value} value={device.value}>
                                            {device.label}
                                        </option>
                                    ))}
                                </select>

                                {errors.type && (
                                    <p role="alert" className="text-sm text-red-600">{errors.type}</p>
                                )}
                            </div>
                        )}

                        <div>
                            <RemoveDeviceCodeInput
                                codes={codes}
                                onChange={(next) => {
                                    setCodes(next);
                                    setErrors((prev) => ({ ...prev, codes: undefined }));
                                }}
                                disabled={saving}
                            />
                            {errors.codes && (
                                <p role="alert" className="mt-[7px] text-sm text-red-600">{errors.codes}</p>
                            )}
                        </div>

                        <div className="space-y-[7px]">
                            <p
                                id="device-status-label"
                                className="font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]"
                            >
                                Status
                            </p>

                            <div
                                role="group"
                                aria-labelledby="device-status-label"
                                className="grid grid-cols-2 gap-4 sm:gap-6"
                            >
                                {STATUS_OPTIONS.map((option) => {
                                    const active = available === option.value;

                                    return (
                                        <button
                                            key={option.label}
                                            type="button"
                                            aria-pressed={active}
                                            disabled={saving}
                                            onClick={() => {
                                                setAvailable(option.value);
                                                setErrors((prev) => ({ ...prev, status: undefined }));
                                            }}
                                            className={cn(
                                                "flex h-[55px] items-center cursor-pointer justify-center gap-2 rounded-[13px] font-[family-name:var(--font-poppins)] text-[16px] font-bold transition disabled:cursor-not-allowed",
                                                option.className,
                                                active
                                                    ? "ring-4 ring-[#0b0b5e]/50"
                                                    : available !== null && "opacity-50"
                                            )}
                                        >
                                            {active && <Check className="h-5 w-5" />}
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {errors.status && (
                                <p role="alert" className="text-sm text-red-600">{errors.status}</p>
                            )}
                        </div>

                        <div className="flex min-h-[59px] items-center gap-3 rounded-[15px] bg-[#e8eef9] px-[17px] py-[12px] text-[#18314b]">
                            <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />

                            <p className="font-[family-name:var(--font-poppins)] text-[14px] leading-[18px]">
                                A alteração só será aplicada no momento que as
                                reservas não interferirem nela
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
                            disabled={saving || !type || codes.length === 0}
                            className="h-[55px] flex-1 rounded-[13px] cursor-pointer bg-[#003078] font-[family-name:var(--font-poppins)] text-[17px] font-semibold text-white shadow-none hover:bg-[#052b66]"
                        >
                            {saving ? "Salvando..." : "Salvar alterações"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
