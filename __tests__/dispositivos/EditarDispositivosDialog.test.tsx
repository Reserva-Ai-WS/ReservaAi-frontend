/**
 * Testes para src/features/dispositivos/EditarDispositivosDialog.tsx:
 * - Tipos permitidos por perfil (MANAGEMENT só Tablet, WEG Notebook/Fone)
 * - Título/descrição e campos exibidos por perfil
 * - Validação de tipo, códigos e status
 * - Botão de salvar desabilitado até ter tipo e código
 * - Envio com sucesso: API, toast, fechamento e onUpdated
 * - Erros da API (Error e valor genérico)
 * - Estado de salvamento desabilita os controles
 * - Cancelar/fechar limpa o formulário e fecha o diálogo
 */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockUpdate = jest.fn();

jest.mock("@/features/dispositivos/api", () => ({
    updateDevicesAvailability: (...args: unknown[]) => mockUpdate(...args),
}));

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({
        open,
        onOpenChange,
        children,
    }: {
        open: boolean;
        onOpenChange: (open: boolean) => void;
        children: React.ReactNode;
    }) =>
        open ? (
            <div role="dialog">
                <button type="button" onClick={() => onOpenChange(false)}>
                    fechar-dialog
                </button>
                {children}
            </div>
        ) : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

import { EditarDispositivosDialog } from "@/features/dispositivos/EditarDispositivosDialog";
import { toast } from "sonner";

function renderizar(
    role: "MANAGEMENT" | "WEG" = "WEG",
    over: Partial<{ open: boolean; onOpenChange: (open: boolean) => void; onUpdated: () => void }> = {}
) {
    const onOpenChange = over.onOpenChange ?? jest.fn();
    const onUpdated = over.onUpdated ?? jest.fn();
    const resultado = render(
        <EditarDispositivosDialog
            open={over.open ?? true}
            onOpenChange={onOpenChange}
            onUpdated={onUpdated}
            role={role}
        />
    );
    return { ...resultado, onOpenChange, onUpdated };
}

async function adicionarCodigo(user: ReturnType<typeof userEvent.setup>, codigo = "12345") {
    await user.type(screen.getByLabelText("Código"), codigo);
    await user.click(screen.getByRole("button", { name: "Adicionar código" }));
}

beforeEach(() => {
    jest.clearAllMocks();
    mockUpdate.mockResolvedValue(undefined);
});

// ===========================================================================
// 1. RENDERIZAÇÃO POR PERFIL
// ===========================================================================
describe("EditarDispositivosDialog — Perfil MANAGEMENT", () => {
    it("mostra o título e a descrição de tablets", () => {
        renderizar("MANAGEMENT");

        expect(screen.getByRole("heading", { name: "Alterar tablets" })).toBeInTheDocument();
        expect(screen.getByText("Senai - Dispositivos")).toBeInTheDocument();
    });

    it("não mostra o seletor de tipo (só altera Tablet)", () => {
        renderizar("MANAGEMENT");

        expect(screen.queryByLabelText("Tipo de dispositivo")).not.toBeInTheDocument();
    });

    it("mostra o campo de código, os status e o aviso", () => {
        renderizar("MANAGEMENT");

        expect(screen.getByLabelText("Código")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Disponível" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeInTheDocument();
        expect(
            screen.getByText(/A alteração só será aplicada/)
        ).toBeInTheDocument();
    });
});

describe("EditarDispositivosDialog — Perfil WEG", () => {
    it("mostra o título e a descrição de dispositivos", () => {
        renderizar("WEG");

        expect(
            screen.getByRole("heading", { name: "Alterar dispositivos" })
        ).toBeInTheDocument();
        expect(screen.getByText("WEG - Dispositivos")).toBeInTheDocument();
    });

    it("oferece apenas Notebook e Fone de ouvido", () => {
        renderizar("WEG");

        const select = screen.getByLabelText("Tipo de dispositivo");
        expect(select).toBeInTheDocument();

        const opcoes = screen.getAllByRole("option").map((o) => o.textContent);
        expect(opcoes).toEqual(["Selecione", "Notebook", "Fone de ouvido"]);
        expect(screen.queryByRole("option", { name: "Tablet" })).not.toBeInTheDocument();
    });
});

describe("EditarDispositivosDialog — Sem permissão", () => {
    it("não renderiza nada quando o diálogo está fechado", () => {
        renderizar("WEG", { open: false });

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 2. VALIDAÇÃO
// ===========================================================================
describe("EditarDispositivosDialog — Validação", () => {
    it("exige tipo, código e status no perfil WEG", () => {
        const { container } = renderizar("WEG");

        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByText("Selecione o tipo de dispositivo.")).toBeInTheDocument();
        expect(screen.getByText("Adicione pelo menos um código.")).toBeInTheDocument();
        expect(screen.getByText("Selecione o status.")).toBeInTheDocument();
        expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("não pede o tipo no perfil MANAGEMENT", () => {
        const { container } = renderizar("MANAGEMENT");

        fireEvent.submit(container.querySelector("form")!);

        expect(
            screen.queryByText("Selecione o tipo de dispositivo.")
        ).not.toBeInTheDocument();
        expect(screen.getByText("Adicione pelo menos um código.")).toBeInTheDocument();
        expect(screen.getByText("Selecione o status.")).toBeInTheDocument();
    });

    it("limpa cada erro ao corrigir o campo", async () => {
        const user = userEvent.setup();
        const { container } = renderizar("WEG");

        fireEvent.submit(container.querySelector("form")!);
        expect(screen.getByText("Selecione o tipo de dispositivo.")).toBeInTheDocument();

        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "NOTEBOOK");
        expect(
            screen.queryByText("Selecione o tipo de dispositivo.")
        ).not.toBeInTheDocument();

        await adicionarCodigo(user);
        expect(screen.queryByText("Adicione pelo menos um código.")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Disponível" }));
        expect(screen.queryByText("Selecione o status.")).not.toBeInTheDocument();
    });

    it("mantém o salvar desabilitado sem tipo ou sem código", async () => {
        const user = userEvent.setup();
        renderizar("WEG");

        const salvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(salvar).toBeDisabled();

        await adicionarCodigo(user);
        expect(salvar).toBeDisabled();

        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "HEADPHONE");
        expect(salvar).toBeEnabled();
    });
});

// ===========================================================================
// 3. ENVIO
// ===========================================================================
describe("EditarDispositivosDialog — Envio", () => {
    it("envia os dados do perfil MANAGEMENT e conclui", async () => {
        const user = userEvent.setup();
        const { onOpenChange, onUpdated } = renderizar("MANAGEMENT");

        await adicionarCodigo(user);
        await user.click(screen.getByRole("button", { name: "Indisponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
        expect(mockUpdate).toHaveBeenCalledWith("TABLET", ["12345"], false);
        expect(toast.success).toHaveBeenCalledWith(
            "Dispositivos atualizados com sucesso!"
        );
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(onUpdated).toHaveBeenCalledTimes(1);
    });

    it("envia o tipo escolhido no perfil WEG", async () => {
        const user = userEvent.setup();
        renderizar("WEG");

        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "NOTEBOOK");
        await adicionarCodigo(user);
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(mockUpdate).toHaveBeenCalledWith("NOTEBOOK", ["12345"], true)
        );
    });

    it("normaliza a lista de códigos antes de enviar", async () => {
        const user = userEvent.setup();
        renderizar("WEG");

        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "HEADPHONE");
        await adicionarCodigo(user, "11111");
        await adicionarCodigo(user, "22222");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(mockUpdate).toHaveBeenCalledWith("HEADPHONE", ["11111", "22222"], true)
        );
    });

    it("mostra a mensagem quando a API responde erro", async () => {
        const user = userEvent.setup();
        mockUpdate.mockRejectedValue(new Error("Dispositivo em uso."));
        const { onOpenChange } = renderizar("MANAGEMENT");

        await adicionarCodigo(user);
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Dispositivo em uso.")
        );
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(toast.success).not.toHaveBeenCalled();
    });

    it("usa a mensagem padrão quando o erro não é uma instância de Error", async () => {
        const user = userEvent.setup();
        mockUpdate.mockRejectedValue("falha");
        renderizar("MANAGEMENT");

        await adicionarCodigo(user);
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Erro ao alterar os dispositivos.")
        );
    });
});

// ===========================================================================
// 4. ESTADO DE SALVAMENTO
// ===========================================================================
describe("EditarDispositivosDialog — Salvando", () => {
    it("mostra 'Salvando...' e desabilita os controles", async () => {
        const user = userEvent.setup();
        let resolver!: (valor: unknown) => void;
        mockUpdate.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));
        const { onOpenChange } = renderizar("MANAGEMENT");

        await adicionarCodigo(user);
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(screen.getByRole("button", { name: "Salvando..." })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();
        expect(screen.getByLabelText("Código")).toBeDisabled();
        expect(screen.getByRole("button", { name: "Adicionar código" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeDisabled();

        await act(async () => { resolver(undefined); });

        await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    });
});

// ===========================================================================
// 5. FECHAMENTO
// ===========================================================================
describe("EditarDispositivosDialog — Fechamento", () => {
    it("fecha pelo botão Cancelar e limpa o formulário", async () => {
        const user = userEvent.setup();
        const { onOpenChange } = renderizar("MANAGEMENT");

        await adicionarCodigo(user, "12345");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        expect(screen.getByText("12345")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(screen.queryByText("12345")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Disponível" })).toHaveAttribute(
            "aria-pressed",
            "false"
        );
        expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("fecha pelo botão do cabeçalho", async () => {
        const user = userEvent.setup();
        const { onOpenChange } = renderizar("WEG");

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("fecha quando o diálogo pede para fechar", async () => {
        const user = userEvent.setup();
        const { onOpenChange } = renderizar("WEG");

        await user.click(screen.getByRole("button", { name: "fechar-dialog" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
    });
});
