"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { CircleX } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogClose,
} from "@/components/ui/dialog";
import { lerProblema, mensagemDe } from "@/lib/problem";
import type { Role, Usuario } from "./types";
import { ROLES, ROTULO_ROLE } from "./utils";

type AtualizarUsuario = {
    name: string;
    registration: string;
    email: string;
    role: Role;
    ativo: boolean;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

const getToken = () => (typeof window !== "undefined" ? localStorage.getItem("token") ?? "" : "");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const campo = (erro?: string) =>
    `h-12 w-full rounded-xl border px-4 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
        erro
            ? "border-red-600 bg-red-50 focus:ring-red-300"
            : "border-[#2a2275] bg-[#f6f5fc] focus:ring-[#0b3a78]/40"
    }`;

function Campo({ id, rotulo, erro, dica, children }: {
    id: string; rotulo: string; erro?: string; dica?: string; children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <label htmlFor={id} className="block text-base font-semibold text-[#151520]">{rotulo}</label>
            {children}
            {erro ? (
                <p id={`${id}-erro`} role="alert" className="text-sm text-red-600">{erro}</p>
            ) : (
                dica && <p className="text-sm text-[#151520]">{dica}</p>
            )}
        </div>
    );
}

function Formulario({ usuario, onCancelar, onSucesso }: {
    usuario: Usuario;
    onCancelar: () => void;
    onSucesso: () => void;
}) {
    const [valores, setValores] = useState<AtualizarUsuario>({
        name: usuario.name,
        registration: usuario.registration,
        email: usuario.email,
        role: usuario.role,
        ativo: usuario.ativo ?? true,
    });
    const [erros, setErros] = useState<Partial<Record<keyof AtualizarUsuario, string>>>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    function alterar(nome: keyof AtualizarUsuario, valor: string | boolean) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined }));
    }

    const props = (nome: Extract<keyof AtualizarUsuario, string>) => ({
        id: nome,
        value: String(valores[nome as keyof AtualizarUsuario]),
        disabled: enviando,
        "aria-invalid": !!erros[nome],
        "aria-describedby": erros[nome] ? `${nome}-erro` : undefined,
    });

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const invalidos: Partial<Record<keyof AtualizarUsuario, string>> = {};
        if (!valores.name.trim()) invalidos.name = "Informe o nome completo.";
        if (!valores.registration.trim()) invalidos.registration = "Informe a matrícula.";
        if (!valores.role) invalidos.role = "Selecione um perfil de acesso.";
        if (!valores.email.trim()) invalidos.email = "Informe o e-mail.";
        else if (!EMAIL.test(valores.email.trim())) invalidos.email = "Informe um e-mail válido.";

        if (Object.keys(invalidos).length) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            const res = await fetch(`${API_BASE}/api/usuarios/${usuario.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
                },
                body: JSON.stringify({
                    name: valores.name.trim(),
                    registration: valores.registration.trim(),
                    email: valores.email.trim(),
                    role: valores.role,
                    ativo: valores.ativo,
                }),
            });

            if (res.ok) {
                toast.success("Usuário atualizado com sucesso.");
                onSucesso();
                return;
            }

            const problema = await lerProblema(res);
            const porCampo: Partial<Record<keyof AtualizarUsuario, string>> = {};
            for (const err of problema.errors ?? []) {
                const campo = err.field as keyof AtualizarUsuario;
                if (campo && !porCampo[campo]) porCampo[campo] = err.message;
            }
            if (Object.keys(porCampo).length) setErros(porCampo);
            else setErroGeral(mensagemDe(problema, "Não foi possível atualizar o usuário."));
        } catch {
            setErroGeral("Não foi possível conectar ao servidor. Tente novamente em instantes.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="mt-6 space-y-5">
            <Campo id="name" rotulo="Nome completo" erro={erros.name}>
                <input {...props("name")} onChange={(e) => alterar("name", e.target.value)}
                       placeholder="Ex.: Maria da Silva" autoComplete="off" className={campo(erros.name)} />
            </Campo>

            <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="registration" rotulo="Matrícula" erro={erros.registration}>
                    <input {...props("registration")} onChange={(e) => alterar("registration", e.target.value)}
                           placeholder="00000" autoComplete="off" className={campo(erros.registration)} />
                </Campo>

                <Campo id="role" rotulo="Perfil de acesso" erro={erros.role}>
                    <div className="relative">
                        <select {...props("role")} onChange={(e) => alterar("role", e.target.value as Role)}
                                className={`${campo(erros.role)} cursor-pointer appearance-none pr-11 ${valores.role ? "" : "text-slate-400"}`}>
                            <option value="" disabled>Selecione</option>
                            {ROLES.map((r) => (
                                <option key={r} value={r} className="text-[#151520]">{ROTULO_ROLE[r]}</option>
                            ))}
                        </select>
                    </div>
                </Campo>
            </div>

            <Campo id="email" rotulo="E-mail" erro={erros.email} dica="Será usado para o login">
                <input {...props("email")} onChange={(e) => alterar("email", e.target.value)}
                       type="email" placeholder="nome@weg.net" autoComplete="off" className={campo(erros.email)} />
            </Campo>

            <Campo id="ativo" rotulo="Status da conta" erro={erros.ativo}>
                <select {...props("ativo")} onChange={(e) => alterar("ativo", e.target.value === "true")}
                        className={`${campo(erros.ativo)} cursor-pointer appearance-none pr-11`}>
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                </select>
            </Campo>

            {erroGeral && (
                <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erroGeral}</p>
            )}

            <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={onCancelar} disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed border border-[#2a2275] bg-white text-base font-semibold text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-60">
                    Cancelar
                </button>
                <button type="submit" disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60">
                    {enviando ? "Atualizando..." : "Atualizar usuário"}
                </button>
            </div>
        </form>
    );
}

export function ModalEditarUsuario({ usuario, onClose, onAtualizado }: {
    usuario: Usuario | null;
    onClose: () => void;
    onAtualizado: () => void;
}) {
    const isOpen = usuario !== null;

    return (
        <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
            <DialogContent
                showCloseButton={false}
                className="max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10"
            >
                <DialogClose asChild>
                    <button type="button" aria-label="Fechar"
                            className="absolute cursor-pointer right-5 top-5 rounded-full text-[#0b0b5e] hover:opacity-70">
                        <CircleX className="size-9" />
                    </button>
                </DialogClose>

                {usuario ? (
                    <>
                        <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Editar usuário</DialogTitle>
                        <DialogDescription className="text-base text-[#151520]">Administrador - Usuários</DialogDescription>

                        <Formulario usuario={usuario} onCancelar={onClose} onSucesso={onAtualizado} />
                    </>
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
