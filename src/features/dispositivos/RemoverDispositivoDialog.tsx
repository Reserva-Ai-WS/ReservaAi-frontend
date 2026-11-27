"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Keyboard, ListChecks } from "lucide-react";
import { toast } from "sonner";

import { listDevices, removeDevices } from "./api";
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
import { ListaSelecaoDispositivos } from "./ListaSelecaoDispositivos";

interface RemoverDispositivosDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onRemoved?: () => void;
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
}

type ModoSelecao = "selecionar" | "digitar";

const MODO_PADRAO: ModoSelecao = "selecionar";

export function RemoverDispositivosDialog({
                                              open,
                                              onOpenChange,
                                              onRemoved,
                                              role,
                                          }: RemoverDispositivosDialogProps) {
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
                if (active) {
                    setLoadError(
                        error instanceof Error
                            ? error.message
                            : "Erro ao carregar os dispositivos."
                    );
                }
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

    async function remover(
        requests: { deviceCategory: DeviceType; serialNumbers: string[] }[]
    ) {
        setSaving(true);

        try {
            for (const request of requests) {
                await removeDevices(request.deviceCategory, request.serialNumbers);
            }

            toast.success("Dispositivos removidos com sucesso!");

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

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canManageDevices) {
            toast.error(
                "Seu perfil não tem permissão para remover dispositivos."
            );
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

            if (!chosenType || validCodes.length === 0) {
                setErrors(newErrors);
                return;
            }

            if (!allowedDeviceTypes.includes(chosenType)) {
                toast.error(
                    "Você não tem permissão para remover esse dispositivo."
                );
                return;
            }

            await remover([
                { deviceCategory: chosenType, serialNumbers: validCodes },
            ]);
            return;
        }

        const selectedDevices = devicesOfType.filter((device) =>
            selectedCodes.includes(device.serialNumber)
        );

        if (!hasType) {
            setErrors({ type: "Selecione o tipo de dispositivo." });
            return;
        }

        if (selectedDevices.length === 0) {
            setErrors({ codes: "Selecione pelo menos um dispositivo." });
            return;
        }

        const devicesByCategory = new Map<DeviceType, string[]>();
        for (const device of selectedDevices) {
            if (!allowedDeviceTypes.includes(device.deviceCategory)) {
                toast.error(
                    "Você não tem permissão para remover esse dispositivo."
                );
                return;
            }

            const codes = devicesByCategory.get(device.deviceCategory) ?? [];
            codes.push(device.serialNumber);
            devicesByCategory.set(device.deviceCategory, codes);
        }

        await remover(
            [...devicesByCategory].map(([deviceCategory, serialNumbers]) => ({
                deviceCategory,
                serialNumbers,
            }))
        );
    }

    if (!canManageDevices) {
        return null;
    }

    return (
        <ModalBase
            aberto={open}
            onFechar={closeDialog}
            titulo={isManager ? "Remover tablets" : "Remover dispositivos"}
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

                <Aviso>
                    O usuário perde o acesso de reservar este
                    dispositivo.
                </Aviso>
            </div>

            <RodapeModal
                tamanho="grande"
                onCancelar={closeDialog}
                textoConfirmar="Salvar alterações"
                carregando={saving}
                textoCarregando="Removendo..."
                confirmarDesabilitado={(mode === "selecionar" && loading) || !canSubmit}
            />
        </ModalBase>
    );
}
