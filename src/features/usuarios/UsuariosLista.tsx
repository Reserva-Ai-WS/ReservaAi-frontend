"use client";

import {useEffect, useMemo, useState} from "react";
import { useRouter } from "next/navigation";
import { UserPlus, UserX } from "lucide-react";
import { ModalCadastroUsuario } from "./ModalCadastroUsuario";
import type {Role, Usuario} from "./types";
import { ROTULO_ROLE } from "./utils";
import ModalRemoverUsuario from "./ModalRemoverUsuario";
import { ModalEditarUsuario } from "./ModalEditarUsuario";
import { Paginacao } from "@/components/Paginacao";
import { MostrarMais } from "@/components/MostrarMais";
import { usePaginacao } from "@/hooks/usePaginacao";
import { Botao } from "@/components/base/Botao";
import { BotaoLink } from "@/components/base/BotaoLink";
import { Selo } from "@/components/base/Selo";
import { CampoBusca } from "@/components/form/CampoBusca";
import { CabecalhoPagina } from "@/components/pagina/CabecalhoPagina";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { TabelaLista, LinhaTabela } from "@/components/pagina/TabelaLista";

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
    const { listaRef, itens, celular, paginacao, maisItens, voltarAoInicio } = usePaginacao(filtrados, !erro && filtrados.length > 0);

    useEffect(() => {
        voltarAoInicio();
    }, [busca, voltarAoInicio]);

    useEffect(() => {
        if (!warning) return;
        const t = setTimeout(() => setWarning(null), 4000);
        return () => clearTimeout(t);
    }, [warning]);

    return (
        <section className="flex min-h-0 flex-col md:h-full">
            <CabecalhoPagina
                titulo="Usuários"
                descricao="Gerencie as contas e os perfis de acesso do sistema."
                acoes={
                    <>
                        <CampoBusca
                            rotulo="Buscar usuário por nome, e-mail ou matrícula"
                            placeholder="Buscar por nome, e-mail ou matrícula"
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            classeContainer="w-full sm:w-72"
                        />
                        <Botao
                            tamanho="compacto"
                            onClick={() => setCadastrando(true)}
                        >
                            <UserPlus className="size-4" /> Cadastrar usuário
                        </Botao>
                    </>
                }
            />

            {warning && (
                <p role="status" className="mt-4 shrink-0 rounded-lg bg-green-50 p-3 text-sm text-green-800">{warning}</p>
            )}

            <TabelaLista
                colunas={["Nome", "Matrícula", "E-mail", "Perfil", isAdmin ? "Ações" : ""]}
                grade={GRID}
                erro={erro}
                listaRef={listaRef}
                className="mt-6"
                vazio={
                    usuarios.length === 0 ? (
                        <EstadoVazio icone={UserX} descricao="Nenhum usuário cadastrado." />
                    ) : filtrados.length === 0 ? (
                        <EstadoVazio descricao="Nenhum usuário encontrado para a busca." />
                    ) : null
                }
            >
                {itens.map((u) => {
                    const user = u.email === logado.email;
                    return (
                        <LinhaTabela key={u.id} grade={GRID} className="text-sm">
                            <span className="block font-semibold">{u.name}</span>
                            <span className="block text-slate-700">{u.registration}</span>
                            <span className="block break-all text-slate-700">{u.email}</span>
                            <Selo cor="azul" className="mt-2 md:mt-0">
                                {ROTULO_ROLE[u.role] ?? u.role}
                            </Selo>
                            <span className="mt-3 flex md:mt-0 gap-2 justify-end w-full">
                                {isAdmin && (
                                    <>
                                        <BotaoLink
                                            variante="discreto"
                                            onClick={() => setEditando(u)}
                                            disabled={user}
                                            title={user ? "Você não pode editar a sua própria conta" : undefined}
                                            className="mr-2"
                                        >
                                            Editar
                                        </BotaoLink>
                                        <BotaoLink
                                            variante="discreto"
                                            onClick={() => setRemoving(u)}
                                            disabled={user}
                                            title={user ? "Você não pode remover a sua própria conta" : undefined}
                                        >
                                            Remover
                                        </BotaoLink>
                                    </>
                                )}
                            </span>
                        </LinhaTabela>
                    );
                })}
            </TabelaLista>

            {!erro && (celular
                ? <MostrarMais {...maisItens} unidade={["usuário", "usuários"]} />
                : <Paginacao {...paginacao} unidade={["usuário", "usuários"]} />)}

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
                usuarios={usuarios}
                onClose={() => setEditando(null)}
                onAtualizado={() => {
                    setEditando(null);
                    router.refresh();
                }}
            />

            <ModalCadastroUsuario
                aberto={cadastrando}
                usuarios={usuarios}
                onFechar={() => setCadastrando(false)}
                onCadastrado={() => { setCadastrando(false); router.refresh(); }}
            />
        </section>
    );
}
