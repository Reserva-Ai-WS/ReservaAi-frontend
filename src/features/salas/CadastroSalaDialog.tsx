"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ApiError } from "@/lib/problem";
import { cadastrarSala, listarSalas } from "./api";
import type { RoomResponse } from "./types";

import { type DeviceRole } from "@/lib/auth/device.permission";
import { Aviso } from "@/components/base/Aviso";
import { CampoTexto } from "@/components/form/CampoTexto";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";

const SALA_REPETIDA = "Já existe uma sala com este nome.";

const normalizarNome = (nome: string) =>
    nome.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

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
    const [salas, setSalas] = useState<RoomResponse[]>([]);
    const [erroNome, setErroNome] = useState<string | undefined>();

    useEffect(() => {
        if (!open || !canManageRooms) return;

        let ativo = true;
        Promise.resolve()
            .then(() => listarSalas())
            .then((lista) => {
                if (ativo && Array.isArray(lista)) setSalas(lista);
            })
            .catch(() => {
                // Sem a lista, a checagem fica só com o back-end (409).
            });

        return () => {
            ativo = false;
        };
    }, [open, canManageRooms]);

    const capacityNumber = Number(capacity);
    const isFormValid =
        location.trim().length > 0 &&
        capacity.trim() !== "" &&
        Number.isInteger(capacityNumber) &&
        capacityNumber > 0;

    function resetForm() {
        setLocation("");
        setCapacity("");
        setErroNome(undefined);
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

        const nomeNormalizado = normalizarNome(trimmedLocation);
        if (salas.some((sala) => normalizarNome(sala.location) === nomeNormalizado)) {
            setErroNome(SALA_REPETIDA);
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
            if (error instanceof ApiError && error.status === 409) {
                setErroNome(error.message || SALA_REPETIDA);
                return;
            }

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
        <ModalBase
            aberto={open}
            onFechar={closeDialog}
            titulo="Cadastrar sala"
            subtitulo="WEG - Salas"
            tamanho="grande"
            bloqueado={saving}
            onSubmit={handleSubmit}
        >
            <div className="space-y-[18px]">
                <CampoTexto
                    id="room-name-input"
                    rotulo="Sala"
                    tamanho="grande"
                    maxLength={225}
                    placeholder="Ex.: Sala de Conectividade"
                    value={location}
                    disabled={saving}
                    erro={erroNome}
                    onChange={(event) => {
                        setLocation(event.target.value);
                        setErroNome(undefined);
                    }}
                />

                <CampoTexto
                    id="room-capacity-input"
                    rotulo="Capacidade"
                    tamanho="grande"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="Ex.: 30"
                    value={capacity}
                    disabled={saving}
                    onChange={(event) => setCapacity(event.target.value)}
                />

                <Aviso>
                    Qualquer usuário poderá reservar essa sala
                    caso esteja disponível
                </Aviso>
            </div>

            <RodapeModal
                tamanho="grande"
                onCancelar={closeDialog}
                textoConfirmar="Salvar alterações"
                carregando={saving}
                textoCarregando="Cadastrando..."
                confirmarDesabilitado={!isFormValid}
            />
        </ModalBase>
    );
}