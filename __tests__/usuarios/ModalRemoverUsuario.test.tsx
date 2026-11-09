/**
 * Testes para o componente ModalRemoverUsuario e função removeUser()
 * Cobertura:
 * - CA-01: Abertura do modal com dados do usuário (iniciais, nome, matrícula, e-mail, perfil)
 * - CA-02: Confirmação e remoção com sucesso (loading state, chamada de onRemoved e onClose)
 * - CA-03: Tratamento de erros RFC 7807 e mensagens de fallback
 * - CA-04: Fechar e cancelar (botão Cancelar, botão Fechar X, ESC, clique no backdrop)
 * - RN-01: Permissão exclusiva de Administrador (bloqueio se role !== ADMIN)
 * - RN-20: Bloqueio de auto-remoção (bloqueio se user.email === loggedUserId)
 */
import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ModalRemoverUsuario, { removeUser } from "@/features/usuarios/ModalRemoverUsuario";
import type { Role, Usuario } from "@/features/usuarios/types";

// ---------------------------------------------------------------------------
// Polyfill do HTMLDialogElement para o JSDOM
// ---------------------------------------------------------------------------
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = jest.fn(function (this: HTMLDialogElement) {
        this.open = true;
    });
    HTMLDialogElement.prototype.close = jest.fn(function (this: HTMLDialogElement) {
        this.open = false;
    });
});

// ---------------------------------------------------------------------------
// Polyfill Response para jsdom
// ---------------------------------------------------------------------------
function fakeResponse(body: string, init?: { status?: number; headers?: Record<string, string> }) {
    const status = init?.status ?? 200;
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: { get: (name: string) => init?.headers?.[name] ?? null },
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

// Mock global de fetch
const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

// ---------------------------------------------------------------------------
// Mock Data e Helpers
// ---------------------------------------------------------------------------
const mockUsuario: Usuario = {
    ativo: true,
    id: "usr-1",
    name: "Ana Paula Souza",
    registration: "12345",
    email: "ana.paula@weg.net",
    role: "WEG",
    createdAt: "2026-01-01T10:00:00Z",
};

const mockUsuarioAdmin: Usuario = {
    ativo: true,
    id: "usr-admin",
    name: "Carlos Admin",
    registration: "99999",
    email: "admin@weg.net",
    role: "ADMIN",
    createdAt: "2026-01-01T10:00:00Z",
};

const defaultProps = {
    user: mockUsuario as Usuario | null,
    loggedUserId: "admin@weg.net",
    loggedUserRole: "ADMIN" as Role,
    onClose: jest.fn(),
    onRemoved: jest.fn(),
};

function renderModal(props: Partial<typeof defaultProps> = {}) {
    const merged = { ...defaultProps, ...props };
    return {
        ...render(<ModalRemoverUsuario {...merged} />),
        props: merged,
    };
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. TESTES UNITÁRIOS DA FUNÇÃO removeUser()
// ===========================================================================
describe("removeUser()", () => {
    it("resolve com sucesso em status 200", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 200 }));
        await expect(removeUser("teste@weg.net")).resolves.toBeUndefined();
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/usuarios?email=teste%40weg.net",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("resolve com sucesso em status 204 No Content", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));
        await expect(removeUser("teste@weg.net")).resolves.toBeUndefined();
    });

    it("codifica caracteres especiais do e-mail no parâmetro da URL", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));
        await removeUser("usuario+teste@weg.net");
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/usuarios?email=usuario%2Bteste%40weg.net",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("lança erro com o campo 'detail' do RFC 7807", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ title: "Conflito", detail: "Usuário possui reservas ativas no sistema." }),
                { status: 409 }
            )
        );

        await expect(removeUser("teste@weg.net")).rejects.toThrow("Usuário possui reservas ativas no sistema.");
    });

    it("lança erro com o campo 'title' quando 'detail' não está disponível", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(JSON.stringify({ title: "Acesso Proibido" }), { status: 403 })
        );

        await expect(removeUser("teste@weg.net")).rejects.toThrow("Acesso Proibido");
    });

    it("usa fallback para status 400 ou 409 quando o body não é JSON", async () => {
        mockFetch.mockResolvedValue({
            status: 400,
            json: async () => { throw new Error("Invalid JSON"); },
        });

        await expect(removeUser("teste@weg.net")).rejects.toThrow("Não foi possível remover este usuário.");
    });

    it("usa fallback para status 401 ou 403 quando o body não é JSON", async () => {
        mockFetch.mockResolvedValue({
            status: 403,
            json: async () => { throw new Error("Invalid JSON"); },
        });

        await expect(removeUser("teste@weg.net")).rejects.toThrow("Você não tem permissão para remover usuários.");
    });

    it("usa fallback genérico para status 500 ou outros", async () => {
        mockFetch.mockResolvedValue({
            status: 500,
            json: async () => { throw new Error("Invalid JSON"); },
        });

        await expect(removeUser("teste@weg.net")).rejects.toThrow("Não foi possível concluir a remoção. Tente novamente.");
    });
});

// ===========================================================================
// 2. CA-01 — ABERTURA DO MODAL E EXIBIÇÃO DE DADOS
// ===========================================================================
describe("ModalRemoverUsuario — CA-01: Abertura e renderização", () => {
    it("não renderiza o conteúdo se user for null", () => {
        renderModal({ user: null });
        expect(screen.queryByText("Remover usuário")).not.toBeInTheDocument();
        expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
    });

    it("chama showModal quando user é informado", () => {
        renderModal({ user: mockUsuario });
        expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
    });

    it("exibe o cabeçalho 'Remover usuário' e subtítulo", () => {
        renderModal({ user: mockUsuario });
        expect(screen.getByRole("heading", { name: "Remover usuário" })).toBeInTheDocument();
        expect(screen.getByText("Administrador - Usuários")).toBeInTheDocument();
    });

    it("calcula e exibe as iniciais do nome do usuário (Ana Paula Souza -> AS)", () => {
        renderModal({ user: mockUsuario });
        expect(screen.getByText("AS")).toBeInTheDocument();
    });

    it("calcula corretamente as iniciais para nomes com uma única palavra", () => {
        renderModal({ user: { ...mockUsuario, name: "Admin" } });
        expect(screen.getByText("A")).toBeInTheDocument();
    });

    it("exibe os dados cadastrais completos do usuário (nome, matrícula, e-mail e rótulo do perfil)", () => {
        renderModal({ user: mockUsuario });
        expect(screen.getByText("Ana Paula Souza")).toBeInTheDocument();
        expect(screen.getByText("12345 - ana.paula@weg.net - Funcionário WEG")).toBeInTheDocument();
    });

    it("exibe o aviso sobre perda de acesso e exclusão das reservas do usuário", () => {
        renderModal({ user: mockUsuario });
        expect(screen.getByText("O usuário perde o acesso ao sistema.")).toBeInTheDocument();
        expect(screen.getByText("Todas as reservas deste usuário também serão removidas.")).toBeInTheDocument();
    });

    it("exibe os botões de ação 'Cancelar' e 'Remover'", () => {
        renderModal({ user: mockUsuario });
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remover" })).toBeInTheDocument();
    });
});

// ===========================================================================
// 3. RN-20 E RN-01 — REGRAS DE BLOQUEIO (AUTO-REMOÇÃO E ROLE)
// ===========================================================================
describe("ModalRemoverUsuario — RN-20 e RN-01: Controle de Acesso e Bloqueios", () => {
    it("RN-20: bloqueia remoção da própria conta se user.email === loggedUserId", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();
        const onRemoved = jest.fn();

        renderModal({
            user: mockUsuarioAdmin,
            loggedUserId: "admin@weg.net", // Mesmo email do usuário selecionado
            loggedUserRole: "ADMIN",
            onClose,
            onRemoved,
        });

        // Deve exibir mensagem de erro específica
        expect(screen.getByText("Você não pode remover a sua própria conta.")).toBeInTheDocument();

        // O botão Remover deve estar desabilitado
        const botaoRemover = screen.getByRole("button", { name: "Remover" });
        expect(botaoRemover).toBeDisabled();

        // Tentar clicar não deve disparar fetch nem callback
        await user.click(botaoRemover);
        expect(mockFetch).not.toHaveBeenCalled();
        expect(onRemoved).not.toHaveBeenCalled();
    });

    it("RN-01: bloqueia remoção se o usuário logado não for ADMIN", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();
        const onRemoved = jest.fn();

        renderModal({
            user: mockUsuario,
            loggedUserId: "gestor@weg.net",
            loggedUserRole: "MANAGEMENT", // Não é ADMIN
            onClose,
            onRemoved,
        });

        expect(screen.getByText("Somente administradores podem remover usuários.")).toBeInTheDocument();

        const botaoRemover = screen.getByRole("button", { name: "Remover" });
        expect(botaoRemover).toBeDisabled();

        await user.click(botaoRemover);
        expect(mockFetch).not.toHaveBeenCalled();
        expect(onRemoved).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 4. CA-04 — CANCELAMENTO E FECHAMENTO DO POP-UP
// ===========================================================================
describe("ModalRemoverUsuario — CA-04: Fechar e cancelar o pop-up", () => {
    it("chama onClose ao clicar no botão 'Cancelar'", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();
        renderModal({ onClose });

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("chama onClose ao clicar no botão Fechar (X)", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();
        renderModal({ onClose });

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("chama onClose ao disparar o evento 'cancel' no diálogo (ex.: tecla ESC)", () => {
        const onClose = jest.fn();
        const { container } = renderModal({ onClose });

        const dialog = container.querySelector("dialog");
        expect(dialog).toBeInTheDocument();

        fireEvent(dialog!, new Event("cancel"));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("chama onClose ao clicar diretamente no backdrop do diálogo", () => {
        const onClose = jest.fn();
        const { container } = renderModal({ onClose });

        const dialog = container.querySelector("dialog");
        // Clicar no elemento dialog em si simula o clique no backdrop
        fireEvent.click(dialog!, { target: dialog });

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("não chama onClose ao clicar dentro do conteúdo interno do modal", () => {
        const onClose = jest.fn();
        renderModal({ onClose });

        // Clica no card de usuário
        fireEvent.click(screen.getByText("Ana Paula Souza"));
        expect(onClose).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 5. CA-02 — REMOÇÃO COM SUCESSO
// ===========================================================================
describe("ModalRemoverUsuario — CA-02: Submissão e remoção com sucesso", () => {
    it("executa fluxo de remoção com sucesso, ativa loading e chama callbacks", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();
        const onRemoved = jest.fn();

        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        renderModal({ onClose, onRemoved });

        const botaoRemover = screen.getByRole("button", { name: "Remover" });
        await user.click(botaoRemover);

        // Verifica se chamou a rota DELETE correta
        expect(mockFetch).toHaveBeenCalledWith(
            `/api/usuarios?email=${encodeURIComponent(mockUsuario.email)}`,
            expect.objectContaining({ method: "DELETE" })
        );

        // Deve notificar a lista e fechar o modal
        await waitFor(() => {
            expect(onRemoved).toHaveBeenCalledWith(mockUsuario);
            expect(onClose).toHaveBeenCalledTimes(1);
        });
    });

    it("exibe 'Removendo…' e aria-busy durante o processamento", async () => {
        const user = userEvent.setup();

        // Promise suspensa para validar estado durante o carregamento
        mockFetch.mockReturnValue(new Promise(() => {}));

        renderModal();

        const botaoRemover = screen.getByRole("button", { name: "Remover" });
        await user.click(botaoRemover);

        expect(screen.getByRole("button", { name: "Removendo…" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Removendo…" })).toHaveAttribute("aria-busy", "true");
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();
    });

    it("não fecha o modal ao tentar cancelar ou teclar ESC durante loading", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();

        mockFetch.mockReturnValue(new Promise(() => {}));

        const { container } = renderModal({ onClose });

        await user.click(screen.getByRole("button", { name: "Remover" }));

        // Tenta cancelar enquanto carrega
        const dialog = container.querySelector("dialog");
        fireEvent(dialog!, new Event("cancel"));
        expect(onClose).not.toHaveBeenCalled();

        // Tenta clicar no backdrop
        fireEvent.click(dialog!, { target: dialog });
        expect(onClose).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 6. CA-03 — TRATAMENTO DE ERROS NA REMOÇÃO
// ===========================================================================
describe("ModalRemoverUsuario — CA-03: Erros da API na remoção", () => {
    it("exibe mensagem detalhada retornada pela API (RFC 7807)", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();
        const onRemoved = jest.fn();

        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({
                    title: "Conflito",
                    status: 409,
                    detail: "Este usuário possui reservas pendentes e não pode ser removido.",
                }),
                { status: 409 }
            )
        );

        renderModal({ onClose, onRemoved });

        await user.click(screen.getByRole("button", { name: "Remover" }));

        expect(
            await screen.findByText("Este usuário possui reservas pendentes e não pode ser removido.")
        ).toBeInTheDocument();

        // Não deve fechar nem disparar onRemoved
        expect(onRemoved).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();

        // O botão deve voltar ao estado 'Remover'
        expect(screen.getByRole("button", { name: "Remover" })).toBeInTheDocument();
    });

    it("exibe mensagem de fallback em caso de erro 400 sem JSON no corpo", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue({
            status: 400,
            json: async () => { throw new Error("Not JSON"); },
        });

        renderModal();
        await user.click(screen.getByRole("button", { name: "Remover" }));

        expect(await screen.findByText("Não foi possível remover este usuário.")).toBeInTheDocument();
    });

    it("exibe mensagem de erro quando fetch sofre falha de rede", async () => {
        const user = userEvent.setup();
        mockFetch.mockRejectedValue(new Error("Falha na conexão com o servidor."));

        renderModal();
        await user.click(screen.getByRole("button", { name: "Remover" }));

        expect(await screen.findByText("Falha na conexão com o servidor.")).toBeInTheDocument();
    });
});
