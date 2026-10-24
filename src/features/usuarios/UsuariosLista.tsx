"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { ModalCadastroUsuario } from "./ModalCadastroUsuario";
import type { Usuario } from "./types";
import { ROTULO_ROLE } from "./utils";

const GRID = "md:grid md:grid-cols-[2fr_1fr_2fr_1.3fr] md:items-center md:gap-4";

export function UsuariosLista({ usuarios, erro }: { usuarios: Usuario[]; erro: string | null }) {
    const router = useRouter();
    const [cadastrando, setCadastrando] = useState(false);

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
                        {usuarios.map((u) => (
                            <li key={u.id} className={`rounded-xl border border-slate-300 bg-white p-4 text-sm md:px-6 ${GRID}`}>
                                <span className="block font-semibold">{u.name}</span>
                                <span className="block text-slate-700">{u.registration}</span>
                                <span className="block break-all text-slate-700">{u.email}</span>
                                <span className="mt-2 inline-flex h-7 w-fit items-center rounded-lg bg-blue-100 px-2.5 text-xs font-semibold text-blue-700 md:mt-0">
                                    {ROTULO_ROLE[u.role] ?? u.role}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <ModalCadastroUsuario
                aberto={cadastrando}
                onFechar={() => setCadastrando(false)}
                onCadastrado={() => { setCadastrando(false); router.refresh(); }} // atualiza a lista sem recarregar a página
            />
        </section>
    );
}
