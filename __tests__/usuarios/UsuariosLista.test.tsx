/**
 * Testes para src/features/usuarios/UsuariosLista.tsx:
 * - Cabeçalho, contagem na paginação e colunas da tabela
 * - Linhas com nome, matrícula, e-mail e rótulo do perfil
 * - Botões Editar/Remover apenas para ADMIN e desabilitados na própria conta
 * - Perfis não-admin não veem a coluna de ações
 * - Estados de erro, lista vazia e aviso de remoção
 * - Abertura/fechamento dos modais de cadastro, edição e remoção
 */
import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Usuario } from "@/features/usuarios/types";

const mockRefresh = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mockRefresh }),
}));

jest.mock("@/hooks/usePaginacao", () => ({
    usePaginacao: (lista: unknown[]) => ({
        listaRef: { current: null },
        itens: lista,
        paginacao: { pagina: 1, porPagina: 6, total: lista.length, onChange: jest.fn() },
        voltarAoInicio: jest.fn(),
    }),
}));

jest.mock("@/features/usuarios/ModalCadastroUsuario", () => ({
    ModalCadastroUsuario: ({
        aberto,
        onFechar,
        onCadastrado,
    }: {
        aberto: boolean;
        onFechar: () => void;
        onCadastrado: () => void;
    }) =>
        aberto ? (
            <div role="dialog">
                <p>cadastro-usuario</p>
                <button type="button" onClick={onFechar}>
                    fechar-cadastro
                </button>
                <button type="button" onClick={onCadastrado}>
                    concluir-cadastro
                </button>
            </div>
        ) : null,
}));

jest.mock("@/features/usuarios/ModalRemoverUsuario", () => ({
    __esModule: true,
    default: ({
        user,
        loggedUserId,
        loggedUserRole,
        onClose,
        onRemoved,
    }: {
        user: { id: string; name: string } | null;
        loggedUserId: string;
        loggedUserRole: string;
        onClose: () => void;
        onRemoved: (u: { id: string; name: string }) => void;
    }) =>
        user ? (
            <div role="dialog">
                <p>{`remover:${user.name}`}</p>
                <p>{`logado:${loggedUserId}|${loggedUserRole}`}</p>
                <button type="button" onClick={onClose}>
                    fechar-remover
                </button>
                <button type="button" onClick={() => { onRemoved(user); onClose(); }}>
                    concluir-remover
                </button>
            </div>
        ) : null,
}));

jest.mock("@/features/usuarios/ModalEditarUsuario", () => ({
    ModalEditarUsuario: ({
        usuario,
        onClose,
        onAtualizado,
    }: {
        usuario: { id: string; name: string } | null;
        onClose: () => void;
        onAtualizado: () => void;
    }) =>
        usuario ? (
            <div role="dialog">
                <p>{`editar:${usuario.name}`}</p>
                <button type="button" onClick={onClose}>
                    fechar-editar
                </button>
                <button type="button" onClick={onAtualizado}>
                    concluir-editar
                </button>
            </div>
        ) : null,
}));

import { UsuariosLista } from "@/features/usuarios/UsuariosLista";
import { ROTULO_ROLE } from "@/features/usuarios/utils";

const admin: Usuario = {
    id: "u1",
    registration: "12345",
    name: "Admin",
    email: "admin@weg.com",
    role: "ADMIN",
    createdAt: "2026-01-10T12:00:00.000Z",
};

const maria: Usuario = {
    id: "u2",
    registration: "23456",
    name: "Maria",
    email: "maria@weg.com",
    role: "WEG",
    createdAt: "2026-02-10T12:00:00.000Z",
};

const joao: Usuario = {
    id: "u3",
    registration: "34567",
    name: "João",
    email: "joao@senai.com",
    role: "SENAI",
    createdAt: "2026-03-10T12:00:00.000Z",
};

const logado = { email: admin.email, role: "ADMIN" as const };

function renderizar(
    over: Partial<{
        usuarios: Usuario[];
        erro: string | null;
        logado: { email: string; role: "ADMIN" | "WEG" | "SENAI" | "MANAGEMENT" };
    }> = {}
) {
    return render(
        <UsuariosLista
            usuarios={over.usuarios ?? [admin, maria, joao]}
            erro={over.erro ?? null}
            logado={over.logado ?? logado}
        />
    );
}

function linhaDe(nome: string) {
    return screen.getByText(nome).closest("li") as HTMLElement;
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. ESTRUTURA
// ===========================================================================
describe("UsuariosLista — Estrutura", () => {
    it("mostra o título e a descrição", () => {
        renderizar();

        expect(screen.getByRole("heading", { name: "Usuários" })).toBeInTheDocument();
        expect(
            screen.getByText("Gerencie as contas e os perfis de acesso do sistema.")
        ).toBeInTheDocument();
    });

    it("mostra as colunas e a contagem na paginação", () => {
        renderizar();

        ["Nome", "Matrícula", "E-mail", "Perfil", "Ações"].forEach((coluna) => {
            expect(screen.getByText(coluna)).toBeInTheDocument();
        });
        expect(screen.getByText("Mostrando 1–3 de 3 usuários")).toBeInTheDocument();
    });

    it("usa o singular quando há um único usuário", () => {
        renderizar({ usuarios: [admin] });

        expect(screen.getByText("Mostrando 1–1 de 1 usuário")).toBeInTheDocument();
    });

    it("mostra os dados de cada usuário", () => {
        renderizar();

        expect(screen.getAllByRole("listitem")).toHaveLength(3);

        expect(within(linhaDe("Admin")).getByText("12345")).toBeInTheDocument();
        expect(within(linhaDe("Admin")).getByText("admin@weg.com")).toBeInTheDocument();
        expect(within(linhaDe("Admin")).getByText(ROTULO_ROLE.ADMIN)).toBeInTheDocument();

        expect(within(linhaDe("Maria")).getByText("23456")).toBeInTheDocument();
        expect(within(linhaDe("Maria")).getByText(ROTULO_ROLE.WEG)).toBeInTheDocument();

        expect(within(linhaDe("João")).getByText(ROTULO_ROLE.SENAI)).toBeInTheDocument();
    });

    it("usa o código do perfil quando não há rótulo conhecido", () => {
        renderizar({
            usuarios: [{ ...maria, role: "DESCONHECIDO" as Usuario["role"] }],
        });

        expect(screen.getByText("DESCONHECIDO")).toBeInTheDocument();
    });
});

// ===========================================================================
// 2. AÇÕES POR PERFIL
// ===========================================================================
describe("UsuariosLista — Ações", () => {
    it("oferece Editar para os outros usuários quando é ADMIN", () => {
        renderizar();

        expect(
            within(linhaDe("Maria")).getByRole("button", { name: "Editar" })
        ).toBeEnabled();
        expect(
            within(linhaDe("João")).getByRole("button", { name: "Editar" })
        ).toBeEnabled();
    });

    it("desabilita Editar na própria conta", () => {
        renderizar();

        const editar = within(linhaDe("Admin")).getByRole("button", {
            name: "Editar",
        });
        expect(editar).toBeDisabled();
        expect(editar).toHaveAttribute(
            "title",
            "Você não pode editar a sua própria conta"
        );
    });

    it("oferece Remover para os outros usuários quando é ADMIN", () => {
        renderizar();

        expect(
            within(linhaDe("Maria")).getByRole("button", { name: "Remover" })
        ).toBeEnabled();
        expect(
            within(linhaDe("João")).getByRole("button", { name: "Remover" })
        ).toBeEnabled();
    });

    it("desabilita Remover na própria conta", () => {
        renderizar();

        const remover = within(linhaDe("Admin")).getByRole("button", {
            name: "Remover",
        });
        expect(remover).toBeDisabled();
        expect(remover).toHaveAttribute(
            "title",
            "Você não pode remover a sua própria conta"
        );
    });

    it.each(["WEG", "SENAI", "MANAGEMENT"] as const)(
        "esconde a coluna de ações para o perfil %s",
        (role) => {
            renderizar({ logado: { email: maria.email, role } });

            expect(screen.queryByText("Ações")).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: "Editar" })
            ).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: "Remover" })
            ).not.toBeInTheDocument();
        }
    );

    it("mantém o cadastro disponível para qualquer perfil logado", async () => {
        const user = userEvent.setup();
        renderizar({ logado: { email: maria.email, role: "WEG" } });

        await user.click(screen.getByRole("button", { name: "Cadastrar usuário" }));

        expect(screen.getByRole("dialog")).toHaveTextContent("cadastro-usuario");
    });
});

// ===========================================================================
// 3. ESTADOS
// ===========================================================================
describe("UsuariosLista — Estados", () => {
    it("mostra o erro sem paginação", () => {
        renderizar({ usuarios: [], erro: "Falha ao carregar." });

        expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar.");
        expect(screen.queryByText("Nenhum usuário cadastrado.")).not.toBeInTheDocument();
        expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    });

    it("mostra a lista vazia", () => {
        renderizar({ usuarios: [] });

        expect(screen.getByText("Nenhum usuário cadastrado.")).toBeInTheDocument();
        expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 4. MODAIS
// ===========================================================================
describe("UsuariosLista — Modais", () => {
    it("abre e fecha o cadastro", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
        expect(screen.getByRole("dialog")).toHaveTextContent("cadastro-usuario");

        await user.click(screen.getByRole("button", { name: "fechar-cadastro" }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockRefresh).not.toHaveBeenCalled();
    });

    it("atualiza a lista ao concluir o cadastro", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
        await user.click(screen.getByRole("button", { name: "concluir-cadastro" }));

        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("abre a edição com o usuário selecionado e atualiza a lista ao concluir", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Maria")).getByRole("button", { name: "Editar" })
        );

        expect(screen.getByRole("dialog")).toHaveTextContent("editar:Maria");

        await user.click(screen.getByRole("button", { name: "concluir-editar" }));

        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("fecha a edição sem atualizar a lista", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("João")).getByRole("button", { name: "Editar" })
        );
        await user.click(screen.getByRole("button", { name: "fechar-editar" }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockRefresh).not.toHaveBeenCalled();
    });

    it("abre a remoção com o usuário e a sessão corretos", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Maria")).getByRole("button", { name: "Remover" })
        );

        expect(screen.getByRole("dialog")).toHaveTextContent("remover:Maria");
        expect(screen.getByRole("dialog")).toHaveTextContent(
            `logado:${admin.email}|ADMIN`
        );
    });

    it("fecha a remoção sem atualizar a lista", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Maria")).getByRole("button", { name: "Remover" })
        );
        await user.click(screen.getByRole("button", { name: "fechar-remover" }));

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockRefresh).not.toHaveBeenCalled();
    });

    it("avisa e atualiza a lista ao remover um usuário", async () => {
        const user = userEvent.setup();
        renderizar();

        await user.click(
            within(linhaDe("Maria")).getByRole("button", { name: "Remover" })
        );
        await user.click(screen.getByRole("button", { name: "concluir-remover" }));

        expect(screen.getByRole("status")).toHaveTextContent(
            "Usuário Maria removido com sucesso."
        );
        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("limpa o aviso após quatro segundos", async () => {
        jest.useFakeTimers();
        try {
            const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
            renderizar();

            await user.click(
                within(linhaDe("Maria")).getByRole("button", { name: "Remover" })
            );
            await user.click(screen.getByRole("button", { name: "concluir-remover" }));
            expect(screen.getByRole("status")).toBeInTheDocument();

            act(() => {
                jest.advanceTimersByTime(4000);
            });

            expect(screen.queryByRole("status")).not.toBeInTheDocument();
        } finally {
            jest.useRealTimers();
        }
    });
});
