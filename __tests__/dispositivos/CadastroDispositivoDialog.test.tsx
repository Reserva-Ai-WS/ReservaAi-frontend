/**
 * Testes para o componente CadastroDispositivoDialog:
 * - Renderização por perfil (MANAGEMENT -> "Cadastrar tablets"; WEG -> "Cadastrar dispositivos")
 * - Visibilidade de tipos permitidos no select (WEG vê Notebook e Fone de ouvido; MANAGEMENT tem Tablet fixo)
 * - Inclusão de códigos de 5 dígitos via CodesInput
 * - Submissão e chamada de createDevices()
 * - Notificações de sucesso e erro com sonner toast
 * - Fechamento via botão Cancelar ou X
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CadastroDispositivoDialog } from "@/features/dispositivos/CadastroDispositivoDialog";
import { createDevices } from "@/features/dispositivos/api";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/features/dispositivos/api", () => ({
    createDevices: jest.fn(),
}));

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

const mockCreateDevices = createDevices as jest.Mock;

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. RENDERIZAÇÃO E DIFERENÇAS POR PERFIL (MANAGEMENT vs WEG)
// ===========================================================================
describe("CadastroDispositivoDialog — Renderização por Perfil", () => {
    it("não renderiza quando open=false", () => {
        render(
            <CadastroDispositivoDialog
                open={false}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("perfil MANAGEMENT: renderiza título 'Cadastrar tablets', subtítulo 'Senai - Dispositivos' e esconde seletor de tipo", () => {
        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        expect(screen.getByRole("heading", { name: "Cadastrar tablets" })).toBeInTheDocument();
        expect(screen.getByText("Senai - Dispositivos")).toBeInTheDocument();

        // O tipo já é fixo em TABLET, portanto não deve renderizar o select
        expect(screen.queryByLabelText(/tipo de dispositivo/i)).not.toBeInTheDocument();
    });

    it("perfil WEG: renderiza título 'Cadastrar dispositivos', subtítulo 'WEG - Dispositivos' e exibe opções permitidas", () => {
        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        expect(screen.getByRole("heading", { name: "Cadastrar dispositivos" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Dispositivos")).toBeInTheDocument();

        const select = screen.getByLabelText(/tipo de dispositivo/i);
        expect(select).toBeInTheDocument();

        // WEG deve ver Notebook e Fone de ouvido, mas NÃO Tablet
        expect(screen.getByRole("option", { name: "Notebook" })).toBeInTheDocument();
        expect(screen.getByRole("option", { name: "Fone de ouvido" })).toBeInTheDocument();
        expect(screen.queryByRole("option", { name: "Tablet" })).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 2. AÇÕES DE FECHAR
// ===========================================================================
describe("CadastroDispositivoDialog — Ações de Cancelamento", () => {
    it("chama onOpenChange(false) ao clicar no botão 'Cancelar'", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={onOpenChange}
                role="MANAGEMENT"
            />
        );

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("chama onOpenChange(false) ao clicar no botão 'Fechar formulário'", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={onOpenChange}
                role="MANAGEMENT"
            />
        );

        await user.click(screen.getByRole("button", { name: /fechar formulário/i }));
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });
});

// ===========================================================================
// 3. FLUXO DE ADIÇÃO DE CÓDIGOS E CADASTRO COM SUCESSO
// ===========================================================================
describe("CadastroDispositivoDialog — Adição de Códigos e Submissão", () => {
    it("mantém a submissão bloqueada se não houver nenhum código", async () => {
        const user = userEvent.setup();

        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        const botaoSalvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(botaoSalvar).toBeDisabled();

        await user.click(botaoSalvar);

        expect(mockCreateDevices).not.toHaveBeenCalled();
    });

    it("cadastra tablets com sucesso para o perfil MANAGEMENT", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        const onCreated = jest.fn();

        mockCreateDevices.mockResolvedValue(undefined);

        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={onOpenChange}
                onCreated={onCreated}
                role="MANAGEMENT"
            />
        );

        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        const botaoAdicionar = screen.getByRole("button", { name: /adicionar código/i });

        // Digita e adiciona o código 10001
        await user.type(inputCodigo, "10001");
        expect(botaoAdicionar).toBeEnabled();
        await user.click(botaoAdicionar);

        // Digita e adiciona o código 10002
        await user.type(inputCodigo, "10002");
        await user.click(botaoAdicionar);

        // Submete o formulário
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockCreateDevices).toHaveBeenCalledWith({
                deviceCategory: "TABLET",
                serialNumbers: ["10001", "10002"],
            });
            expect(toast.success).toHaveBeenCalledWith("Dispositivos cadastrados com sucesso!");
            expect(onOpenChange).toHaveBeenCalledWith(false);
            expect(onCreated).toHaveBeenCalled();
        });
    });

    it("cadastra notebooks com sucesso para o perfil WEG", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        mockCreateDevices.mockResolvedValue(undefined);

        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={onOpenChange}
                role="WEG"
            />
        );

        // Seleciona a categoria Notebook
        await user.selectOptions(screen.getByLabelText(/tipo de dispositivo/i), "NOTEBOOK");

        // Adiciona um código de 5 dígitos
        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        await user.type(inputCodigo, "55555");
        await user.click(screen.getByRole("button", { name: /adicionar código/i }));

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockCreateDevices).toHaveBeenCalledWith({
                deviceCategory: "NOTEBOOK",
                serialNumbers: ["55555"],
            });
            expect(toast.success).toHaveBeenCalledWith("Dispositivos cadastrados com sucesso!");
        });
    });

    it("exibe mensagem de erro via toast quando createDevices falha", async () => {
        const user = userEvent.setup();
        mockCreateDevices.mockRejectedValue(new Error("Código 12345 já cadastrado no sistema."));

        render(
            <CadastroDispositivoDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        await user.type(inputCodigo, "12345");
        await user.click(screen.getByRole("button", { name: /adicionar código/i }));

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith("Código 12345 já cadastrado no sistema.");
        });
    });
});
