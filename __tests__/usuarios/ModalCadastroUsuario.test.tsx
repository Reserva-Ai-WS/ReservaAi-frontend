/**
 * Testes do componente ModalCadastroUsuario
 * Cobertura: CA-01 (abertura e conteúdo), CA-02 (sucesso), CA-03 (erros), CA-04 (fechar),
 * matrícula e e-mail únicos (RN-41/42/46)
 */
import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalCadastroUsuario } from "@/features/usuarios/ModalCadastroUsuario";
import type { Usuario } from "@/features/usuarios/types";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks globais
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
    },
}));

// Substitui o Dialog do Radix por um wrapper acessível simples.
// O DialogClose aqui chama onOpenChange(false) que, no componente real, dispara onFechar.
// No mock precisamos capturar a referência de onOpenChange.
let capturedOnOpenChange: ((open: boolean) => void) | undefined;

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, onOpenChange, children }: {
        open: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode;
    }) => {
        capturedOnOpenChange = onOpenChange;
        return open ? <div role="dialog">{children}</div> : null;
    },
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogClose: ({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) => {
        // Quando o usuário clicar no botão embrulhado por DialogClose, simula o Dialog fechando.
        if (asChild && React.isValidElement(children)) {
            return React.cloneElement(children as React.ReactElement<{ onClick?: () => void }>, {
                onClick: () => capturedOnOpenChange?.(false),
            });
        }
        return <>{children}</>;
    },
    DialogTitle: ({ children, ...props }: { children: React.ReactNode; className?: string }) =>
        <h2 {...props}>{children}</h2>,
    DialogDescription: ({ children, ...props }: { children: React.ReactNode; className?: string }) =>
        <p {...props}>{children}</p>,
}));

// ---------------------------------------------------------------------------
// Polyfill Response para jsdom (que não possui a Web API Response)
// ---------------------------------------------------------------------------
function fakeResponse(body: string, init?: { status?: number; headers?: Record<string, string> }) {
    return {
        ok: (init?.status ?? 200) >= 200 && (init?.status ?? 200) < 300,
        status: init?.status ?? 200,
        headers: { get: (name: string) => init?.headers?.[name] ?? null },
        json: async () => JSON.parse(body),
        text: async () => body,
    };
}

// Mock global de fetch
const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const onFechar = jest.fn();
const onCadastrado = jest.fn();

function renderModal(aberto = true) {
    return render(
        <ModalCadastroUsuario aberto={aberto} onFechar={onFechar} onCadastrado={onCadastrado} />
    );
}

async function preencherFormulario(user: ReturnType<typeof userEvent.setup>, overrides: Partial<{
    name: string; registration: string; email: string; role: string;
}> = {}) {
    const dados = {
        name: "Maria da Silva",
        registration: "12345",
        email: "maria@weg.net",
        role: "WEG",
        ...overrides,
    };

    await user.clear(screen.getByLabelText(/nome completo/i));
    if (dados.name) await user.type(screen.getByLabelText(/nome completo/i), dados.name);

    await user.clear(screen.getByLabelText(/número de cadastro/i));
    if (dados.registration) await user.type(screen.getByLabelText(/número de cadastro/i), dados.registration);

    await user.clear(screen.getByLabelText(/e-mail/i));
    if (dados.email) await user.type(screen.getByLabelText(/e-mail/i), dados.email);

    if (dados.role) {
        await user.selectOptions(screen.getByLabelText(/perfil/i), dados.role);
    }
}

beforeEach(() => {
    jest.clearAllMocks();
    capturedOnOpenChange = undefined;
});

// ---------------------------------------------------------------------------
// CA-01 — Abertura do pop-up com formulário em branco
// ---------------------------------------------------------------------------
describe("CA-01 — Abertura do modal", () => {
    it("exibe o modal quando aberto=true", () => {
        renderModal(true);
        expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("não exibe o modal quando aberto=false", () => {
        renderModal(false);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("exibe o título 'Cadastrar usuário'", () => {
        renderModal();
        expect(screen.getByRole("heading", { name: /cadastrar usuário/i })).toBeInTheDocument();
    });

    it("exibe todos os campos obrigatórios em branco", () => {
        renderModal();
        expect(screen.getByLabelText(/nome completo/i)).toHaveValue("");
        expect(screen.getByLabelText(/número de cadastro/i)).toHaveValue("");
        expect(screen.getByLabelText(/e-mail/i)).toHaveValue("");
    });

    it("exibe as opções de perfil: WEG, SENAI, MANAGEMENT, ADMIN", () => {
        renderModal();
        const select = screen.getByLabelText(/perfil/i);
        expect(within(select as HTMLElement).getByRole("option", { name: /funcionário weg/i })).toBeInTheDocument();
        expect(within(select as HTMLElement).getByRole("option", { name: /docente/i })).toBeInTheDocument();
        expect(within(select as HTMLElement).getByRole("option", { name: /gestor senai/i })).toBeInTheDocument();
        expect(within(select as HTMLElement).getByRole("option", { name: /administrador/i })).toBeInTheDocument();
    });

    it("exibe os botões 'Cancelar' e 'Salvar alterações'", () => {
        renderModal();
        expect(screen.getByRole("button", { name: /cancelar/i })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /salvar alterações/i })).toBeInTheDocument();
    });
});

// ---------------------------------------------------------------------------
// CA-04 — Fechar o pop-up sem enviar
// ---------------------------------------------------------------------------
describe("CA-04 — Fechar o modal", () => {
    it("chama onFechar ao clicar em 'Cancelar'", async () => {
        const user = userEvent.setup();
        renderModal();
        await user.click(screen.getByRole("button", { name: /cancelar/i }));
        expect(onFechar).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("chama onFechar ao clicar no botão 'Fechar' (X)", async () => {
        const user = userEvent.setup();
        renderModal();
        await user.click(screen.getByRole("button", { name: /fechar/i }));
        expect(onFechar).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });
});

// ---------------------------------------------------------------------------
// CA-03 — Validação client-side (campos em branco / e-mail inválido)
// ---------------------------------------------------------------------------
describe("CA-03 — Validações client-side", () => {
    it("exibe erros ao submeter formulário com apenas role selecionada sem preencher outros campos", async () => {
        const user = userEvent.setup();
        renderModal();

        // Seleciona role para habilitar o botão submit
        await user.selectOptions(screen.getByLabelText(/perfil/i), "WEG");
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText(/informe o nome completo/i)).toBeInTheDocument();
        expect(screen.getByText(/informe o número de cadastro/i)).toBeInTheDocument();
        expect(screen.getByText(/informe o e-mail/i)).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("exibe erro de e-mail inválido", async () => {
        const user = userEvent.setup();
        renderModal();
        await preencherFormulario(user, { email: "email-invalido" });
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText(/informe um e-mail válido/i)).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("exibe erro quando matrícula não tem 5 dígitos", async () => {
        const user = userEvent.setup();
        renderModal();
        await preencherFormulario(user, { registration: "123" });
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText(/deve ter 5 dígitos/i)).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("limpa o erro de um campo ao editá-lo", async () => {
        const user = userEvent.setup();
        renderModal();

        // Seleciona role para habilitar o botão, então submete
        await user.selectOptions(screen.getByLabelText(/perfil/i), "WEG");
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));
        expect(await screen.findByText(/informe o nome completo/i)).toBeInTheDocument();

        // Edita o campo — erro deve sumir
        await user.type(screen.getByLabelText(/nome completo/i), "João");
        expect(screen.queryByText(/informe o nome completo/i)).not.toBeInTheDocument();
    });
});

// ---------------------------------------------------------------------------
// CA-02 — Cadastro com sucesso
// ---------------------------------------------------------------------------
describe("CA-02 — Cadastro com sucesso", () => {
    it("chama fetch POST /api/usuarios, exibe toast e chama onCadastrado", async () => {
        const user = userEvent.setup();
        renderModal();

        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 201 }));

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledWith(
                "/api/usuarios",
                expect.objectContaining({ method: "POST" })
            );
            expect(toast.success).toHaveBeenCalledWith("Usuário cadastrado com sucesso.");
            expect(onCadastrado).toHaveBeenCalledTimes(1);
        });
    });

    it("exibe 'Salvando...' no botão durante o envio", async () => {
        const user = userEvent.setup();
        renderModal();

        // Fetch que nunca resolve durante este tick
        mockFetch.mockReturnValue(new Promise(() => {}));

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByRole("button", { name: /salvando/i })).toBeInTheDocument();
    });
});

// ---------------------------------------------------------------------------
// CA-03 — Erros retornados pela API (400 / 409)
// ---------------------------------------------------------------------------
describe("CA-03 — Erros da API", () => {
    it("exibe mensagem de erro por campo quando a API retorna 400 com RFC 7807", async () => {
        const user = userEvent.setup();
        renderModal();

        mockFetch.mockResolvedValue(fakeResponse(
            JSON.stringify({
                title: "Dados inválidos",
                status: 400,
                errors: [{ field: "email", message: "E-mail inválido" }],
            }),
            { status: 400, headers: { "Content-Type": "application/problem+json" } }
        ));

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText("E-mail inválido")).toBeInTheDocument();
        expect(onCadastrado).not.toHaveBeenCalled();
    });

    it("exibe a mensagem do 409 de e-mail repetido", async () => {
        const user = userEvent.setup();
        renderModal();

        mockFetch.mockResolvedValue(fakeResponse(
            JSON.stringify({
                title: "Conflito",
                status: 409,
                detail: "E-mail já cadastrado.",
            }),
            { status: 409, headers: { "Content-Type": "application/problem+json" } }
        ));

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText(/e-mail já cadastrado/i)).toBeInTheDocument();
        expect(onCadastrado).not.toHaveBeenCalled();
    });

    it("exibe mensagem de erro de conectividade quando fetch lança exceção", async () => {
        const user = userEvent.setup();
        renderModal();

        mockFetch.mockRejectedValue(new Error("Network error"));

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText(/não foi possível conectar ao servidor/i)).toBeInTheDocument();
        expect(onCadastrado).not.toHaveBeenCalled();
    });
});

// ---------------------------------------------------------------------------
// Matrícula e e-mail únicos (RN-41/42/46)
// ---------------------------------------------------------------------------
describe("Matrícula e e-mail únicos", () => {
    const existente: Usuario = {
        id: "u1",
        name: "Carlos Alberto",
        registration: "12345",
        email: "maria@weg.net",
        role: "WEG",
        createdAt: "2026-01-01T00:00:00.000Z",
    };

    it("não envia quando a matrícula ou o e-mail já existem", async () => {
        const user = userEvent.setup();
        render(
            <ModalCadastroUsuario aberto onFechar={onFechar} onCadastrado={onCadastrado} usuarios={[existente]} />
        );

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText("Já existe um usuário com esta matrícula.")).toBeInTheDocument();
        expect(screen.getByText("Já existe um usuário com este e-mail.")).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("mostra o 409 de matrícula da API no campo da matrícula", async () => {
        const user = userEvent.setup();
        renderModal();

        mockFetch.mockResolvedValue(fakeResponse(
            JSON.stringify({ title: "Conflito", status: 409, detail: "Matrícula já cadastrada." }),
            { status: 409, headers: { "Content-Type": "application/problem+json" } }
        ));

        await preencherFormulario(user);
        await user.click(screen.getByRole("button", { name: /salvar alterações/i }));

        expect(await screen.findByText("Matrícula já cadastrada.")).toBeInTheDocument();
        expect(screen.getByLabelText(/número de cadastro/i)).toHaveAttribute("aria-invalid", "true");
        expect(onCadastrado).not.toHaveBeenCalled();
    });
});
