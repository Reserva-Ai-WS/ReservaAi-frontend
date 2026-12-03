"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Keyboard, ListChecks } from "lucide-react";
import { toast } from "sonner";

import { ApiError } from "@/lib/problem";
import { listDevices, updateDevicesAvailability } from "./api";
import type { Device, DeviceType } from "./types";

import {
    getAllowedDeviceTypes,
    type DeviceRole,
} from "@/lib/auth/device.permission";

import { Aviso } from "@/components/base/Aviso";
import { CampoSelect } from "@/components/form/CampoSelect";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";
import { ListaCodigos } from "@/components/form/ListaCodigos";
import { GrupoAlternancia } from "@/components/form/GrupoAlternancia";
import { SeletorStatus } from "@/components/form/SeletorStatus";
import { ListaSelecaoDispositivos } from "./ListaSelecaoDispositivos";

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

interface FormErrors {
    type?: string;
    codes?: string;
    status?: string;
}

type ModoSelecao = "selecionar" | "digitar";

const MODO_PADRAO: ModoSelecao = "selecionar";

const AVISO_INDISPONIVEL =
    "Dispositivos com reservas pendentes ou aprovadas não podem ficar indisponíveis. Cancele essas reservas antes.";
const AVISO_PADRAO = "A alteração vale para todos os dispositivos selecionados.";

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
    const mensagemVazia =
        visibleDevices.length === 0
            ? "Nenhum dispositivo cadastrado para o seu perfil."
            : !hasType
                ? "Selecione o tipo de dispositivo para ver os códigos."
                : "Nenhum dispositivo cadastrado nesse tipo.";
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
            // 409: algum dispositivo tem reservas e não pode ficar indisponível (RN-23/36)
            if (error instanceof ApiError && error.status === 409) {
                setErrors((prev) => ({ ...prev, status: error.message || AVISO_INDISPONIVEL }));
                return;
            }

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
        <ModalBase
            aberto={open}
            onFechar={closeDialog}
            titulo={isManager ? "Alterar tablets" : "Alterar dispositivos"}
            subtitulo={isManager ? "Senai - Dispositivos" : "WEG - Dispositivos"}
            tamanho="grande"
            bloqueado={saving}
            onSubmit={handleSubmit}
            noValidate
        >
            <GrupoAlternancia
                rotulo="Forma de selecionar dispositivos"
                valor={mode}
                onChange={changeMode}
                disabled={saving}
                opcoes={[
                    { valor: "selecionar", rotulo: "Selecionar dispositivos", icone: ListChecks },
                    { valor: "digitar", rotulo: "Digitar códigos", icone: Keyboard },
                ]}
                className="mb-[18px]"
            />

            <div className="space-y-[18px]">
                {!isManager && (
                    <CampoSelect
                        id="device-type"
                        rotulo="Tipo de dispositivo"
                        tamanho="grande"
                        value={deviceType}
                        disabled={saving}
                        onChange={(event) => changeType(event.target.value as DeviceType | "")}
                        opcoes={visibleDeviceTypes.map((device) => ({ valor: device.value, rotulo: device.label }))}
                        erro={errors.type}
                    />
                )}

                {mode === "digitar" ? (
                    <ListaCodigos
                        id="remove-device-code"
                        placeholder="Digite o código"
                        codigos={typedCodes}
                        onChange={(next) => {
                            setTypedCodes(next);
                            setErrors((prev) => ({ ...prev, codes: undefined }));
                        }}
                        disabled={saving}
                        erro={errors.codes}
                    />
                ) : (
                    <ListaSelecaoDispositivos
                        dispositivos={devicesOfType}
                        selecionados={selectedCodes}
                        onAlternar={toggleCode}
                        onAlternarTodos={toggleAll}
                        rotuloTipo={typeLabel}
                        carregando={loading}
                        erroCarregamento={loadError}
                        onTentarNovamente={retryLoad}
                        mensagemVazia={mensagemVazia}
                        disabled={saving}
                        erro={errors.codes}
                    />
                )}

                <SeletorStatus
                    valor={available}
                    onChange={(valor) => {
                        setAvailable(valor);
                        setErrors((prev) => ({ ...prev, status: undefined }));
                    }}
                    disabled={saving}
                    erro={errors.status}
                />

                <Aviso>
                    {available === false ? AVISO_INDISPONIVEL : AVISO_PADRAO}
                </Aviso>
            </div>

            <RodapeModal
                tamanho="grande"
                onCancelar={closeDialog}
                textoConfirmar="Salvar alterações"
                carregando={saving}
                textoCarregando="Salvando..."
                confirmarDesabilitado={(mode === "selecionar" && loading) || !canSubmit}
            />
        </ModalBase>
    );
}
