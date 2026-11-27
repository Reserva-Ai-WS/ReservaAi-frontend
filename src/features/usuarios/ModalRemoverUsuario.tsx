"use client";

import { useState } from "react";
import { removeUser } from "./api";
import type { Role, Usuario } from "./types";
import { ROTULO_ROLE } from "./utils";

import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";

export { removeUser };

function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return (parts[0][0] + last).toUpperCase();
}

interface Props {
    user: Usuario | null;
    loggedUserId: Usuario["id"];
    loggedUserRole: Role;
    onClose: () => void;
    onRemoved: (user: Usuario) => void;
}

export default function ModalRemoverUsuario({
                                                user,
                                                loggedUserId,
                                                loggedUserRole,
                                                onClose,
                                                onRemoved,
                                            }: Props) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isOpen = user !== null;
    const isAdmin = loggedUserRole === "ADMIN";
    const isSelf = user !== null && user.email === loggedUserId;
    const blocked = !isAdmin || isSelf;

    const fechar = () => {
        setError(null);
        onClose();
    };

    const confirm = async () => {
        if (!user || blocked || loading) return;
        setLoading(true);
        setError(null);
        try {
            await removeUser(user.email);
            setLoading(false);
            onRemoved(user);
            fechar();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erro inesperado.");
            setLoading(false);
        }
    };

    return (
        <ModalBase
            aberto={isOpen}
            onFechar={fechar}
            titulo="Remover usuário"
            subtitulo="Administrador - Usuários"
            bloqueado={loading}
        >
            {user && (
                <>
                    <div className="flex items-center gap-4 rounded-2xl bg-[#f5f6f8] px-4 py-3.5 sm:px-[1.4rem] sm:py-4">
                        <span
                            aria-hidden="true"
                            className="grid h-[3.4rem] w-[3.4rem] flex-none place-items-center rounded-full bg-[#06065a] text-[1.3rem] font-medium text-white sm:h-[4.2rem] sm:w-[4.2rem] sm:text-[1.6rem]"
                        >
                            {initials(user.name)}
                        </span>
                        <div className="min-w-0">
                            <p className="break-words text-xl font-medium">{user.name}</p>
                            <p className="mt-0.5 break-words text-sm text-[#8a8f9c]">
                                {user.registration} - {user.email} - {ROTULO_ROLE[user.role]}
                            </p>
                        </div>
                    </div>

                    <Aviso>
                        <div className="flex flex-col gap-1">
                            <p>O usuário perde o acesso ao sistema.</p>
                            <p>Todas as reservas deste usuário também serão removidas.</p>
                        </div>
                    </Aviso>

                    {isSelf && <MensagemErro>Você não pode remover a sua própria conta.</MensagemErro>}
                    {!isAdmin && <MensagemErro>Somente administradores podem remover usuários.</MensagemErro>}
                    {error && <MensagemErro>{error}</MensagemErro>}

                    <RodapeModal
                        onCancelar={fechar}
                        textoConfirmar="Remover"
                        onConfirmar={confirm}
                        carregando={loading}
                        textoCarregando="Removendo…"
                        confirmarDesabilitado={blocked}
                    />
                </>
            )}
        </ModalBase>
    );
}
