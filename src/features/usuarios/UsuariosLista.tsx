"use client";

import { SCROLL } from "@/lib/scrollbar";
import {useEffect, useMemo, useState} from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus } from "lucide-react";
import { ModalCadastroUsuario } from "./ModalCadastroUsuario";
import type {Role, Usuario} from "./types";
import { ROTULO_ROLE } from "./utils";
import ModalRemoverUsuario from "./ModalRemoverUsuario";
import { ModalEditarUsuario } from "./ModalEditarUsuario";
import { Paginacao } from "@/components/Paginacao";
import { Input } from "@/components/ui/input";
import { usePaginacao } from "@/hooks/usePaginacao";

const GRID = "md:grid md:grid-cols-[2fr_1fr_2fr_1.3fr_6rem] md:items-center md:gap-4";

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
    const [editando, setEditando] = useState<Usuario | null>(null);
    const [warning, setWarning] = useState<string | null>(null);
    const [busca, setBusca] = useState("");

    const isAdmin = logado.role === "ADMIN";
    const filtrados = useMemo(() => {
        const termo = busca.trim().toLowerCase();
        if (!termo) return usuarios;
        return usuarios.filter((u) =>
            u.name.toLowerCase().includes(termo) ||
            u.email.toLowerCase().includes(termo) ||
            u.registration.toLowerCase().includes(termo),
        );
    }, [usuarios, busca]);
    const { listaRef, itens, paginacao, voltarAoInicio } = usePaginacao(filtrados, !erro && filtrados.length > 0);

    useEffect(() => {
        voltarAoInicio();
    }, [busca, voltarAoInicio]);

    useEffect(() => {
        if (!warning) return;
        const t = setTimeout(() => setWarning(null), 4000);
        return () => clearTimeout(t);
    }, [warning]);

    return (
        <section className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-[#0f1a5c]">Usuários</h1>
                    <p className="mt-1 text-sm text-slate-700">Gerencie as contas e os perfis de acesso do sistema.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                        <Input
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            placeholder="Buscar por nome, e-mail ou matrícula"
                            aria-label="Buscar usuário por nome, e-mail ou matrícula"
                            className="h-10 w-72 pl-9"
                        />
                    </div>
                    <button type="button" onClick={() => setCadastrando(true)}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#0b3a78] px-4 text-sm font-semibold text-white hover:bg-[#09305f]">
                        <UserPlus className="size-4" /> Cadastrar usuário
                    </button>
                </div>
            </div>

            {warning && (
                <p role="status" className="mt-4 shrink-0 rounded-lg bg-green-50 p-3 text-sm text-green-800">{warning}</p>
            )}

            <div className="mt-6 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white">
                <div className={`hidden shrink-0 bg-[#f1f5fb] px-[41px] py-3 text-sm font-bold uppercase text-[#0f1a5c] ${GRID}`}>
                    <span>Nome</span><span>Matrícula</span><span>E-mail</span><span>Perfil</span><span>{isAdmin && "Ações"}</span>
                </div>

                {erro ? (
                    <p role="alert" className="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{erro}</p>
                ) : usuarios.length === 0 ? (
                    <p className="px-4 py-12 text-center text-sm text-slate-600">Nenhum usuário cadastrado.</p>
                ) : filtrados.length === 0 ? (
                    <p className="px-4 py-12 text-center text-sm text-slate-600">Nenhum usuário encontrado para a busca.</p>
                ) : (
                    <ul ref={listaRef} className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 ${SCROLL}`}>
                        {itens.map((u) => {
                            const user = u.email === logado.email;
                            return (
                                <li key={u.id} className={`shrink-0 rounded-xl border border-slate-300 bg-white p-4 text-sm md:px-6 ${GRID}`}>
                                    <span className="block font-semibold">{u.name}</span>
                                    <span className="block text-slate-700">{u.registration}</span>
                                    <span className="block break-all text-slate-700">{u.email}</span>
                                    <span className="mt-2 inline-flex h-7 w-fit items-center rounded-lg bg-blue-100 px-2.5 text-xs font-semibold text-blue-700 md:mt-0">
                                        {ROTULO_ROLE[u.role] ?? u.role}
                                    </span>
                                    <span className="mt-3 flex md:mt-0 gap-2 justify-end w-full">
                                        {isAdmin && (
                                            <>
                                                <button type="button"
                                                        onClick={() => { setEditando(u); }}
                                                        disabled={user}
                                                        title={user ? "Você não pode editar a sua própria conta" : undefined}
                                                        className="text-sm font-semibold cursor-pointer text-[#0b3a78] hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline mr-2">
                                                    Editar
                                                </button>
                                                <button type="button"
                                                        onClick={() => setRemoving(u)}
                                                        disabled={user}
                                                        title={user ? "Você não pode remover a sua própria conta" : undefined}
                                                        className="text-sm font-semibold cursor-pointer text-[#0b3a78] hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline">
                                                    Remover
                                                </button>
                                            </>
                                        )}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {!erro && <Paginacao {...paginacao} unidade={["usuário", "usuários"]} />}

            <ModalRemoverUsuario
                user={removing}
                loggedUserId={logado.email}
                loggedUserRole={logado.role}
                onClose={() => setRemoving(null)}
                onRemoved={(u) => {
                    setWarning(`Usuário ${u.name} removido com sucesso.`);
                    router.refresh();
                }}
            />

            <ModalEditarUsuario
                usuario={editando}
                onClose={() => setEditando(null)}
                onAtualizado={() => {
                    setEditando(null);
                    router.refresh();
                }}
            />

            <ModalCadastroUsuario
                aberto={cadastrando}
                onFechar={() => setCadastrando(false)}
                onCadastrado={() => { setCadastrando(false); router.refresh(); }}
            />
        </section>
    );
}
