/**
 * Testes do componente ModalEditarUsuario
 * Cobertura: renderização com dados existentes, validações, sucesso, erro de API, cancelamento/fechamento,
 * matrícula e e-mail únicos (RN-41/42/46)
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalEditarUsuario } from "@/features/usuarios/ModalEditarUsuario";
import type { Usuario } from "@/features/usuarios/types";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
    },
}));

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

function fakeResponse(body: string, init?: { status?: number; contentType?: string }) {
    const status = init?.status ?? 200;
    const contentType = init?.contentType ?? "application/json";
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: {
            get: (h: string) => (h.toLowerCase() === "content-type" ? contentType : null),
        },
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

const usuarioExemplo: Usuario = {
    id: "uuid-123",
    name: "Carlos Alberto",
    registration: "98765",
    email: "carlos@weg.net",
    role: "WEG",
    createdAt: "2026-01-01T00:00:00.000Z",
};

describe("ModalEditarUsuario", () => {
    const onCloseMock = jest.fn();
    const onAtualizadoMock = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        global.fetch = jest.fn();
    });

    it("não renderiza quando usuario é null", () => {
        render(<ModalEditarUsuario usuario={null} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("preenche os campos com os dados do usuário a ser editado", () => {
        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        expect(screen.getByRole("heading", { name: "Editar usuário" })).toBeInTheDocument();
        expect(screen.getByDisplayValue("Carlos Alberto")).toBeInTheDocument();
        expect(screen.getByDisplayValue("98765")).toBeInTheDocument();
        expect(screen.getByDisplayValue("carlos@weg.net")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Funcionário WEG")).toBeInTheDocument();
    });

    it("valida campos obrigatórios ao limpar valores", async () => {
        const user = userEvent.setup();
        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        const nomeInput = screen.getByLabelText("Nome completo");
        await user.clear(nomeInput);

        const emailInput = screen.getByLabelText("E-mail");
        await user.clear(emailInput);

        await user.click(screen.getByRole("button", { name: "Atualizar usuário" }));

        expect(screen.getByText("Informe o nome completo.")).toBeInTheDocument();
        expect(screen.getByText("Informe o e-mail.")).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("aceita apenas cinco dígitos na matrícula", async () => {
        const user = userEvent.setup();
        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        const matricula = screen.getByLabelText("Matrícula");
        await user.clear(matricula);
        await user.type(matricula, "ab12c3456");

        expect(matricula).toHaveValue("12345");
    });

    it("rejeita matrícula com menos de cinco dígitos antes de chamar a API", async () => {
        const user = userEvent.setup();
        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        const matricula = screen.getByLabelText("Matrícula");
        await user.clear(matricula);
        await user.type(matricula, "123");
        await user.click(screen.getByRole("button", { name: "Atualizar usuário" }));

        expect(screen.getByText("O número de cadastro deve ter 5 dígitos.")).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("submete com sucesso chamando PATCH /api/usuarios/[id], exibe toast e chama onAtualizado", async () => {
        const user = userEvent.setup();
        (global.fetch as jest.Mock).mockResolvedValueOnce(
            fakeResponse(JSON.stringify({ id: "uuid-123", name: "Carlos Editado" }))
        );

        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        const nomeInput = screen.getByLabelText("Nome completo");
        await user.clear(nomeInput);
        await user.type(nomeInput, "Carlos Editado");

        await user.click(screen.getByRole("button", { name: "Atualizar usuário" }));

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                "/api/usuarios/uuid-123",
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: "Carlos Editado",
                        registration: "98765",
                        email: "carlos@weg.net",
                        role: "WEG",
                    }),
                }
            );
        });

        expect(toast.success).toHaveBeenCalledWith("Usuário atualizado com sucesso.");
        expect(onAtualizadoMock).toHaveBeenCalledTimes(1);
    });

    it("exibe erros por campo retornados pelo backend (RFC 7807)", async () => {
        const user = userEvent.setup();
        const problem = JSON.stringify({
            title: "Erro de validação",
            status: 400,
            errors: [{ field: "email", message: "E-mail já está em uso." }],
        });
        (global.fetch as jest.Mock).mockResolvedValueOnce(fakeResponse(problem, { status: 400 }));

        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        await user.click(screen.getByRole("button", { name: "Atualizar usuário" }));

        expect(await screen.findByText("E-mail já está em uso.")).toBeInTheDocument();
        expect(onAtualizadoMock).not.toHaveBeenCalled();
    });

    it("fecha o modal ao clicar no botão Cancelar", async () => {
        const user = userEvent.setup();
        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("fecha o modal ao clicar no botão de fechar (X)", async () => {
        const user = userEvent.setup();
        render(<ModalEditarUsuario usuario={usuarioExemplo} onClose={onCloseMock} onAtualizado={onAtualizadoMock} />);

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });
});

describe("ModalEditarUsuario — Matrícula e e-mail únicos", () => {
    const outro: Usuario = {
        id: "uuid-999",
        name: "Joana Lima",
        registration: "11111",
        email: "joana@weg.net",
        role: "SENAI",
        createdAt: "2026-01-01T00:00:00.000Z",
    };

    beforeEach(() => {
        jest.clearAllMocks();
        global.fetch = jest.fn();
    });

    it("não acusa o próprio usuário quando os dados não mudam", async () => {
        const user = userEvent.setup();
        (global.fetch as jest.Mock).mockResolvedValue(fakeResponse("", { status: 204 }));
        render(
            <ModalEditarUsuario
                usuario={usuarioExemplo}
                usuarios={[usuarioExemplo, outro]}
                onClose={jest.fn()}
                onAtualizado={jest.fn()}
            />
        );

        await user.click(screen.getByRole("button", { name: "Atualizar usuário" }));

        await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
        expect(screen.queryByText(/Já existe um usuário/)).not.toBeInTheDocument();
    });

    it("não envia quando a matrícula pertence a outro usuário", async () => {
        const user = userEvent.setup();
        render(
            <ModalEditarUsuario
                usuario={usuarioExemplo}
                usuarios={[usuarioExemplo, outro]}
                onClose={jest.fn()}
                onAtualizado={jest.fn()}
            />
        );

        const matricula = screen.getByLabelText("Matrícula");
        await user.clear(matricula);
        await user.type(matricula, "11111");
        await user.click(screen.getByRole("button", { name: "Atualizar usuário" }));

        expect(screen.getByText("Já existe um usuário com esta matrícula.")).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });
});
