"use client";

import { useState } from "react";
import { removeUser } from "./api";
import type { Role, Usuario } from "./types";
import { ROTULO_ROLE } from "./utils";

import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";
import { ModalBase } from "@/components/modal/ModalBase";
import { RodapeModal } from "@/components/modal/RodapeModal";
import { CardResumo } from "@/components/card/CardResumo";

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
                    <CardResumo
                        icone={
                            <span
                                aria-hidden="true"
                                className="grid size-14 shrink-0 place-items-center rounded-full bg-[#00064F] text-[1.3rem] font-medium text-white"
                            >
                                {initials(user.name)}
                            </span>
                        }
                        titulo={user.name}
                        subtitulo={`${user.registration} - ${user.email} - ${ROTULO_ROLE[user.role]}`}
                    />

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
