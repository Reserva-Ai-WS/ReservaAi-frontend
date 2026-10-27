"use client";

import {useEffect, useState} from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { ModalCadastroUsuario } from "./ModalCadastroUsuario";
import type {Role, Usuario} from "./types";
import { ROTULO_ROLE } from "./utils";
import ModalRemoverUsuario from "./ModalRemoverUsuario";

const GRID = "md:grid md:grid-cols-[2fr_1fr_2fr_1.3fr_auto] md:items-center md:gap-4";

export interface UsuarioLogado {
    email: string;
    role: Role;
}

interface Props {
    usuarios: Usuario[];
    erro: string | null;
    logado: UsuarioLogado;
}

export function UsuariosLista({ usuarios, erro, logado }: Props) {
    const router = useRouter();
    const [cadastrando, setCadastrando] = useState(false);
    const [removing, setRemoving] = useState<Usuario | null>(null);
    const [warning, setWarning] = useState<string | null>(null);

    const isAdmin = logado.role === "ADMIN";

    useEffect(() => {
        if (!warning) return;
        const t = setTimeout(() => setWarning(null), 4000);
        return () => clearTimeout(t);
    }, [warning]);

    return (
        <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-[#0f1a5c]">Usuários</h1>
                    <p className="mt-1 text-sm text-slate-700">Gerencie as contas e os perfis de acesso do sistema.</p>
                </div>
                <button type="button" onClick={() => setCadastrando(true)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b3a78] px-4 text-sm font-semibold text-white hover:bg-[#09305f]">
                    <UserPlus className="size-4" /> Cadastrar usuário
                </button>
            </div>

            {warning && (
                <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{warning}</p>
            )}

            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-300 bg-white">
                <div className={`hidden bg-[#f1f5fb] px-10 py-3 text-sm font-bold uppercase text-[#0f1a5c] ${GRID}`}>
                    <span>Nome</span><span>Matrícula</span><span>E-mail</span><span>Perfil</span>
                </div>

                {erro ? (
                    <p role="alert" className="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{erro}</p>
                ) : usuarios.length === 0 ? (
                    <p className="px-4 py-12 text-center text-sm text-slate-600">Nenhum usuário cadastrado.</p>
                ) : (
                    <ul className="space-y-3 p-4">
                        {usuarios.map((u) => {
                            const user = u.email === logado.email;
                            return (
                                <li key={u.id} className={`rounded-xl border border-slate-300 bg-white p-4 text-sm md:px-6 ${GRID}`}>
                                    <span className="block font-semibold">{u.name}</span>
                                    <span className="block text-slate-700">{u.registration}</span>
                                    <span className="block break-all text-slate-700">{u.email}</span>
                                    <span className="mt-2 inline-flex h-7 w-fit items-center rounded-lg bg-blue-100 px-2.5 text-xs font-semibold text-blue-700 md:mt-0">
                                        {ROTULO_ROLE[u.role] ?? u.role}
                                    </span>
                                    <span className="mt-3 block md:mt-0">
                                        {isAdmin && (
                                            <button type="button"
                                                    onClick={() => setRemoving(u)}
                                                    disabled={user}
                                                    title={user ? "Você não pode remover a sua própria conta" : undefined}
                                                    className="text-sm font-semibold text-[#0b3a78] hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline">
                                                Remover
                                            </button>
                                        )}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <ModalRemoverUsuario
                user={removing}
                loggedUserId={logado.email}
                loggedUserRole={logado.role}
                onClose={() => setRemoving(null)}
                onRemoved={(u) => {
                    setWarning(`Usuário ${u.name} removido com sucesso.`);
                    router.refresh(); // same pattern as the register modal: the row disappears without a full reload
                }}
            />

            <ModalCadastroUsuario
                aberto={cadastrando}
                onFechar={() => setCadastrando(false)}
                onCadastrado={() => { setCadastrando(false); router.refresh(); }} // atualiza a lista sem recarregar a página
            />
        </section>
    );
}
