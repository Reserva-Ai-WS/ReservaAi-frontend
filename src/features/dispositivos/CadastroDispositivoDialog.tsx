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

import { CodesInput } from "./CadastroCodigoInput";

import { createDevices } from "./api";
import type { DeviceType } from "./types";

import {
    getAllowedDeviceTypes,
    type DeviceRole,
} from "@/lib/auth/device.permission";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";
import { CampoSelect } from "@/components/form/CampoSelect";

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
                            {isManager
                                ? "Cadastrar tablets"
                                : "Cadastrar dispositivos"}
                        </DialogTitle>

                        <DialogDescription className="mt-2 font-[family-name:var(--font-poppins)] text-[16px] leading-5 text-[#171721]">
                            {isManager
                                ? "Senai - Dispositivos"
                                : "WEG - Dispositivos"}
                        </DialogDescription>
                    </DialogHeader>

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

                        <CodesInput
                            codes={codes}
                            onChange={setCodes}
                            disabled={saving}
                        />

                        <Aviso>
                            Qualquer usuário poderá reservar esses dipositivos
                            caso esteja disponível e
                            se estiver dentro da quantidade máxima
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
                            disabled={!type || codes.length === 0}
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
