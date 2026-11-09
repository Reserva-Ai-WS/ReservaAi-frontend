/**
 * Testes para o componente RemoverDispositivoDialog:
 * - Renderização por perfil (MANAGEMENT -> "Remover tablets"; WEG -> "Remover dispositivos")
 * - Visibilidade de categorias permitidas no select
 * - Desabilitação do botão Salvar enquanto não houver códigos adicionados
 * - Chamada de removeDevices() com códigos higienizados
 * - Tratamento de feedback com sonner toast (sucesso e erro)
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RemoverDispositivosDialog } from "@/features/dispositivos/RemoverDispositivoDialog";
import { removeDevices } from "@/features/dispositivos/api";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/features/dispositivos/api", () => ({
    removeDevices: jest.fn(),
}));

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

const mockRemoveDevices = removeDevices as jest.Mock;

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. RENDERIZAÇÃO E DIFERENÇAS POR PERFIL
// ===========================================================================
describe("RemoverDispositivoDialog — Renderização por Perfil", () => {
    it("não renderiza quando open=false", () => {
        render(
            <RemoverDispositivosDialog
                open={false}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("MANAGEMENT: exibe título 'Remover tablets' e subtítulo 'Senai - Dispositivos'", () => {
        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        expect(screen.getByRole("heading", { name: "Remover tablets" })).toBeInTheDocument();
        expect(screen.getByText("Senai - Dispositivos")).toBeInTheDocument();
        expect(screen.queryByLabelText(/tipo de dispositivo/i)).not.toBeInTheDocument();
    });

    it("WEG: exibe título 'Remover dispositivos' e select com Notebook e Fone de ouvido", () => {
        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        expect(screen.getByRole("heading", { name: "Remover dispositivos" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Dispositivos")).toBeInTheDocument();

        expect(screen.getByRole("option", { name: "Notebook" })).toBeInTheDocument();
        expect(screen.getByRole("option", { name: "Fone de ouvido" })).toBeInTheDocument();
        expect(screen.queryByRole("option", { name: "Tablet" })).not.toBeInTheDocument();
    });

    it("chama onOpenChange(false) ao clicar no botão 'Cancelar'", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={onOpenChange}
                role="MANAGEMENT"
            />
        );

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });
});

// ===========================================================================
// 2. VALIDAÇÕES E SUBMISSÃO
// ===========================================================================
describe("RemoverDispositivoDialog — Validações e Submissão", () => {
    it("mantém o botão 'Salvar alterações' desabilitado enquanto nenhum código for adicionado", () => {
        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        const botaoSalvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(botaoSalvar).toBeDisabled();
    });

    it("remove tablets com sucesso para o perfil MANAGEMENT", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        const onRemoved = jest.fn();

        mockRemoveDevices.mockResolvedValue(undefined);

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={onOpenChange}
                onRemoved={onRemoved}
                role="MANAGEMENT"
            />
        );

        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        const botaoAdicionar = screen.getByRole("button", { name: /adicionar código/i });

        await user.type(inputCodigo, "12345");
        await user.click(botaoAdicionar);

        const botaoSalvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(botaoSalvar).toBeEnabled();
        await user.click(botaoSalvar);

        await waitFor(() => {
            expect(mockRemoveDevices).toHaveBeenCalledWith("TABLET", ["12345"]);
            expect(toast.success).toHaveBeenCalledWith("Dispositivos removidos com sucesso!");
            expect(onOpenChange).toHaveBeenCalledWith(false);
            expect(onRemoved).toHaveBeenCalled();
        });
    });

    it("remove fones de ouvido com sucesso para o perfil WEG", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        mockRemoveDevices.mockResolvedValue(undefined);

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={onOpenChange}
                role="WEG"
            />
        );

        await user.selectOptions(screen.getByLabelText(/tipo de dispositivo/i), "HEADPHONE");

        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        await user.type(inputCodigo, "98765");
        await user.click(screen.getByRole("button", { name: /adicionar código/i }));

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockRemoveDevices).toHaveBeenCalledWith("HEADPHONE", ["98765"]);
            expect(toast.success).toHaveBeenCalledWith("Dispositivos removidos com sucesso!");
        });
    });

    it("exibe mensagem de erro via toast quando a exclusão é rejeitada", async () => {
        const user = userEvent.setup();
        mockRemoveDevices.mockRejectedValue(
            new Error("Um ou mais códigos não foram encontrados nessa categoria.")
        );

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        await user.type(inputCodigo, "00000");
        await user.click(screen.getByRole("button", { name: /adicionar código/i }));

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith(
                "Um ou mais códigos não foram encontrados nessa categoria."
            );
        });
    });
});
