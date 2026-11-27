"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { createDevices } from "./api";
import type { DeviceType } from "./types";

import {
    getAllowedDeviceTypes,
    type DeviceRole,
} from "@/lib/auth/device.permission";
import { Aviso } from "@/components/base/Aviso";
import { CampoSelect } from "@/components/form/CampoSelect";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";
import { ListaCodigos } from "@/components/form/ListaCodigos";

interface DispositivoFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated?: () => void;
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

export function CadastroDispositivoDialog({
                                          open,
                                          onOpenChange,
                                          onCreated,
                                          role,
                                      }: DispositivoFormDialogProps) {
    const isManager = role === "MANAGEMENT";
    const allowedDeviceTypes = getAllowedDeviceTypes(role);

    const visibleDeviceTypes = DEVICE_TYPES.filter((device) =>
        allowedDeviceTypes.includes(device.value)
    );

    const canManageDevices = visibleDeviceTypes.length > 0;

    const [type, setType] = useState<DeviceType | "">(
        role === "MANAGEMENT" ? "TABLET" : ""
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

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!canManageDevices) {
            toast.error(
                "Seu perfil não tem permissão para cadastrar dispositivos."
            );
            return;
        }

        const deviceType: DeviceType | "" = isManager
            ? "TABLET"
            : type;

        if (!deviceType) {
            toast.error("Selecione o tipo de dispositivo.");
            return;
        }

        if (!allowedDeviceTypes.includes(deviceType)) {
            toast.error(
                "Você não tem permissão para cadastrar esse dispositivo."
            );
            return;
        }

        const validCodes = [
            ...new Set(
                codes.map((code) => code.trim()).filter(Boolean)
            ),
        ];

        if (validCodes.length === 0) {
            toast.error("Adicione pelo menos um código.");
            return;
        }

        setSaving(true);

        try {
            await createDevices(
                {
                    deviceCategory: deviceType,
                    serialNumbers: validCodes,
                }
            );

            toast.success("Dispositivos cadastrados com sucesso!");

            resetForm();
            onOpenChange(false);
            onCreated?.();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Erro ao cadastrar os dispositivos."
            );
        } finally {
            setSaving(false);
        }
    }

    if (!canManageDevices) {
        return null;
    }

    return (
        <ModalBase
            aberto={open}
            onFechar={closeDialog}
            titulo={isManager ? "Cadastrar tablets" : "Cadastrar dispositivos"}
            subtitulo={isManager ? "Senai - Dispositivos" : "WEG - Dispositivos"}
            tamanho="grande"
            bloqueado={saving}
            onSubmit={handleSubmit}
        >
            <div className="space-y-[18px]">
                {!isManager && (
                    <CampoSelect
                        id="device-type"
                        rotulo="Tipo de dispositivo"
                        tamanho="grande"
                        value={type}
                        disabled={saving}
                        onChange={(event) => setType(event.target.value as DeviceType | "")}
                        opcoes={visibleDeviceTypes.map((device) => ({ valor: device.value, rotulo: device.label }))}
                    />
                )}

                <ListaCodigos
                    id="device-code"
                    codigos={codes}
                    onChange={setCodes}
                    disabled={saving}
                />

                <Aviso>
                    Qualquer usuário poderá reservar esses dipositivos
                    caso esteja disponível e
                    se estiver dentro da quantidade máxima
                </Aviso>
            </div>

            <RodapeModal
                tamanho="grande"
                onCancelar={closeDialog}
                textoConfirmar="Salvar alterações"
                carregando={saving}
                textoCarregando="Cadastrando..."
                confirmarDesabilitado={!type || codes.length === 0}
            />
        </ModalBase>
    );
}
