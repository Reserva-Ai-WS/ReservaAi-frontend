"use client";

import { SCROLL } from "@/lib/scrollbar";
import { useEffect, useState, type FormEvent } from "react";
import { Check, CircleX, Info, Keyboard, ListChecks } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import { RemoveDeviceCodeInput } from "./RemoverCodigoInput";
import { listDevices, updateDevicesAvailability } from "./api";
import type { Device, DeviceType } from "./types";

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

type ModoSelecao = "selecionar" | "digitar";

const MODO_PADRAO: ModoSelecao = "selecionar";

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

    const [devices, setDevices] = useState<Device[]>([]);
    const [mode, setMode] = useState<ModoSelecao>(MODO_PADRAO);
    const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
    const [deviceType, setDeviceType] = useState<DeviceType | "">(
        isManager ? "TABLET" : ""
    );
    const [typedCodes, setTypedCodes] = useState<string[]>([]);
    const [available, setAvailable] = useState<boolean | null>(null);
    const [errors, setErrors] = useState<FormErrors>({});
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [saving, setSaving] = useState(false);

    const visibleDevices = devices
        .filter((device) => allowedDeviceTypes.includes(device.deviceCategory))
        .sort(
            (a, b) =>
                allowedDeviceTypes.indexOf(a.deviceCategory) -
                    allowedDeviceTypes.indexOf(b.deviceCategory) ||
                a.serialNumber.localeCompare(b.serialNumber)
        );

    // Only the devices of the chosen type are listed; until a type is chosen, nothing is.
    const devicesOfType = deviceType
        ? visibleDevices.filter((device) => device.deviceCategory === deviceType)
        : [];
    const typeLabel =
        DEVICE_TYPES.find((type) => type.value === deviceType)?.label ?? "";

    const allSelected =
        devicesOfType.length > 0 &&
        devicesOfType.every((device) => selectedCodes.includes(device.serialNumber));

    const hasType = deviceType !== "";
    const canSubmit =
        mode === "digitar"
            ? hasType && typedCodes.length > 0
            : selectedCodes.length > 0;

    useEffect(() => {
        if (!open || !canManageDevices) return;

        let active = true;

        async function load() {
            if (!active) return;

            setLoading(true);
            setLoadError(null);
            setDevices([]);

            try {
                const lista = await listDevices();
                if (active) setDevices(lista);
            } catch (error) {
                if (!active) return;
                setLoadError(
                    error instanceof Error
                        ? error.message
                        : "Erro ao carregar os dispositivos."
                );
            } finally {
                if (active) setLoading(false);
            }
        }

        void Promise.resolve().then(load);

        return () => {
            active = false;
        };
    }, [open, canManageDevices, reloadKey]);

    function resetForm() {
        setMode(MODO_PADRAO);
        setSelectedCodes([]);
        setDeviceType(isManager ? "TABLET" : "");
        setTypedCodes([]);
        setAvailable(null);
        setErrors({});
    }

    function closeDialog() {
        if (saving) return;

        resetForm();
        onOpenChange(false);
    }

    function changeMode(nextMode: ModoSelecao) {
        if (saving || nextMode === mode) return;

        setMode(nextMode);
        setSelectedCodes([]);
        setTypedCodes([]);
        setErrors((prev) => ({ ...prev, type: undefined, codes: undefined }));
    }

    function toggleCode(serialNumber: string) {
        setSelectedCodes((current) =>
            current.includes(serialNumber)
                ? current.filter((code) => code !== serialNumber)
                : [...current, serialNumber]
        );
        setErrors((prev) => ({ ...prev, codes: undefined }));
    }

    function changeType(next: DeviceType | "") {
        setDeviceType(next);
        setSelectedCodes([]);
        setErrors((prev) => ({ ...prev, type: undefined, codes: undefined }));
    }

    function toggleAll() {
        setSelectedCodes(
            allSelected ? [] : devicesOfType.map((device) => device.serialNumber)
        );
        setErrors((prev) => ({ ...prev, codes: undefined }));
    }

    function retryLoad() {
        setReloadKey((key) => key + 1);
    }

    async function salvar(
        requests: { deviceCategory: DeviceType; serialNumbers: string[] }[],
        status: boolean
    ) {
        setSaving(true);

        try {
            for (const request of requests) {
                await updateDevicesAvailability(
                    request.deviceCategory,
                    request.serialNumbers,
                    status
                );
            }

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

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canManageDevices) {
            toast.error("Seu perfil não tem permissão para alterar dispositivos.");
            return;
        }

        if (mode === "digitar") {
            const chosenType = isManager ? "TABLET" : deviceType;
            const validCodes = [
                ...new Set(typedCodes.map((code) => code.trim()).filter(Boolean)),
            ];

            const newErrors: FormErrors = {};
            if (!chosenType) {
                newErrors.type = "Selecione o tipo de dispositivo.";
            }
            if (validCodes.length === 0) {
                newErrors.codes = "Adicione pelo menos um código.";
            }
            if (available === null) {
                newErrors.status = "Selecione o status.";
            }

            if (!chosenType || validCodes.length === 0 || available === null) {
                setErrors(newErrors);
                return;
            }

            if (!allowedDeviceTypes.includes(chosenType)) {
                toast.error("Você não tem permissão para alterar esse dispositivo.");
                return;
            }

            await salvar(
                [{ deviceCategory: chosenType, serialNumbers: validCodes }],
                available
            );
            return;
        }

        const selectedDevices = devicesOfType.filter((device) =>
            selectedCodes.includes(device.serialNumber)
        );

        const newErrors: FormErrors = {};
        if (!hasType) {
            newErrors.type = "Selecione o tipo de dispositivo.";
        } else if (selectedDevices.length === 0) {
            newErrors.codes = "Selecione pelo menos um dispositivo.";
        }
        if (available === null) newErrors.status = "Selecione o status.";

        if (available === null || selectedDevices.length === 0) {
            setErrors(newErrors);
            return;
        }

        const devicesByCategory = new Map<DeviceType, string[]>();
        for (const device of selectedDevices) {
            if (!allowedDeviceTypes.includes(device.deviceCategory)) {
                toast.error("Você não tem permissão para alterar esse dispositivo.");
                return;
            }

            const codes = devicesByCategory.get(device.deviceCategory) ?? [];
            codes.push(device.serialNumber);
            devicesByCategory.set(device.deviceCategory, codes);
        }

        await salvar(
            [...devicesByCategory].map(([deviceCategory, serialNumbers]) => ({
                deviceCategory,
                serialNumbers,
            })),
            available
        );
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
                className={`max-h-[92vh] w-[calc(100%-24px)] max-w-[646px] gap-0 overflow-y-auto rounded-[34px] border-0 bg-white p-0 font-[family-name:var(--font-poppins)] text-[#151520] shadow-none outline-none ring-0 sm:max-w-[646px] ${SCROLL}`}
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

                    <div
                        role="group"
                        aria-label="Forma de selecionar dispositivos"
                        className="mb-[18px] grid grid-cols-2 gap-3 sm:gap-4"
                    >
                        <button
                            type="button"
                            aria-pressed={mode === "selecionar"}
                            disabled={saving}
                            onClick={() => changeMode("selecionar")}
                            className={cn(
                                "flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-[13px] border px-2 py-2 text-center font-[family-name:var(--font-poppins)] text-[13px] font-semibold leading-tight transition disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:text-[15px]",
                                mode === "selecionar"
                                    ? "border-[#003078] bg-[#003078] text-white"
                                    : "border-[#272477] bg-[#f7f7fb] text-[#073780] hover:bg-[#eef1f8]"
                            )}
                        >
                            <ListChecks className="h-5 w-5" />
                            Selecionar dispositivos
                        </button>

                        <button
                            type="button"
                            aria-pressed={mode === "digitar"}
                            disabled={saving}
                            onClick={() => changeMode("digitar")}
                            className={cn(
                                "flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-[13px] border px-2 py-2 text-center font-[family-name:var(--font-poppins)] text-[13px] font-semibold leading-tight transition disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:text-[15px]",
                                mode === "digitar"
                                    ? "border-[#003078] bg-[#003078] text-white"
                                    : "border-[#272477] bg-[#f7f7fb] text-[#073780] hover:bg-[#eef1f8]"
                            )}
                        >
                            <Keyboard className="h-5 w-5" />
                            Digitar códigos
                        </button>
                    </div>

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
                                    value={deviceType}
                                    disabled={saving}
                                    aria-invalid={!!errors.type}
                                    onChange={(event) => changeType(event.target.value as DeviceType | "")}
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

                        {mode === "digitar" ? (
                            <div className="space-y-[18px]">
                                <div>
                                    <RemoveDeviceCodeInput
                                        codes={typedCodes}
                                        onChange={(next) => {
                                            setTypedCodes(next);
                                            setErrors((prev) => ({ ...prev, codes: undefined }));
                                        }}
                                        disabled={saving}
                                    />
                                    {errors.codes && (
                                        <p role="alert" className="mt-[7px] text-sm text-red-600">{errors.codes}</p>
                                    )}
                                </div>
                            </div>
                        ) : (
                        <fieldset className="space-y-[7px]" disabled={saving || loading}>
                            <div className="flex min-h-[24px] items-center justify-between gap-3">
                                <legend className="font-[family-name:var(--font-poppins)] text-[16px] font-semibold leading-5 text-[#171721]">
                                    Códigos dos dispositivos
                                </legend>

                                {!loading && !loadError && devicesOfType.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={toggleAll}
                                        disabled={saving}
                                        className="cursor-pointer font-[family-name:var(--font-poppins)] text-[14px] font-semibold text-[#073780] underline underline-offset-2 transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {allSelected ? "Limpar seleção" : "Selecionar todos"}
                                    </button>
                                )}
                            </div>

                            {loading && (
                                <p
                                    role="status"
                                    className="rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[23px] py-5 text-[14px] text-[#5a5a6b]"
                                >
                                    Carregando dispositivos...
                                </p>
                            )}

                            {!loading && loadError && (
                                <div className="space-y-2 rounded-[13px] border border-red-300 bg-red-50 px-[23px] py-4">
                                    <p role="alert" className="text-[14px] text-red-700">
                                        {loadError}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={retryLoad}
                                        disabled={saving}
                                        className="cursor-pointer text-[14px] font-semibold text-[#073780] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Tentar novamente
                                    </button>
                                </div>
                            )}

                            {!loading && !loadError && visibleDevices.length === 0 && (
                                <p className="rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[23px] py-5 text-[14px] text-[#5a5a6b]">
                                    Nenhum dispositivo cadastrado para o seu perfil.
                                </p>
                            )}

                            {!loading && !loadError && visibleDevices.length > 0 && !hasType && (
                                <p className="rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[23px] py-5 text-[14px] text-[#5a5a6b]">
                                    Selecione o tipo de dispositivo para ver os códigos.
                                </p>
                            )}

                            {!loading && !loadError && visibleDevices.length > 0 && hasType && devicesOfType.length === 0 && (
                                <p className="rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[23px] py-5 text-[14px] text-[#5a5a6b]">
                                    Nenhum dispositivo cadastrado nesse tipo.
                                </p>
                            )}

                            {!loading && !loadError && devicesOfType.length > 0 && (
                                <div className="overflow-hidden rounded-[13px] border border-[#272477] bg-[#f7f7fb]">
                                    {devicesOfType.map((device, index) => {
                                        const checked = selectedCodes.includes(device.serialNumber);

                                        return (
                                            <label
                                                key={device.id}
                                                className={cn(
                                                    "flex min-h-[54px] cursor-pointer items-center gap-3 px-[18px] transition hover:bg-[#eef1f8]",
                                                    index > 0 && "border-t border-[#7775a8]",
                                                    saving && "cursor-not-allowed opacity-60"
                                                )}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    disabled={saving}
                                                    onChange={() => toggleCode(device.serialNumber)}
                                                    aria-label={`${device.serialNumber} - ${typeLabel}`}
                                                    className="h-5 w-5 shrink-0 cursor-pointer accent-[#003078] disabled:cursor-not-allowed"
                                                />

                                                <span className="min-w-0 flex-1 break-all text-[16px] font-semibold text-[#151520]">
                                                    {device.serialNumber}
                                                </span>

                                                <span
                                                    data-testid={`status-${device.serialNumber}`}
                                                    className={cn(
                                                        "shrink-0 rounded-full px-3 py-1 font-[family-name:var(--font-poppins)] text-[12px] font-semibold",
                                                        device.available
                                                            ? "bg-[#d6f5e3] text-[#0b5b2e]"
                                                            : "bg-[#fde0dd] text-[#9b1c12]"
                                                    )}
                                                >
                                                    {device.available ? "Disponível" : "Indisponível"}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}

                            {errors.codes && (
                                <p role="alert" className="mt-[7px] text-sm text-red-600">
                                    {errors.codes}
                                </p>
                            )}
                        </fieldset>
                        )}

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
                                <p role="alert" className="text-sm text-red-600">
                                    {errors.status}
                                </p>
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
                            disabled={
                                saving ||
                                (mode === "selecionar" && loading) ||
                                !canSubmit
                            }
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
