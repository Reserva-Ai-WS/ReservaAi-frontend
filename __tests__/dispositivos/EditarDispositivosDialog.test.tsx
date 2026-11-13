/**
 * Testes para src/features/dispositivos/EditarDispositivosDialog.tsx:
 * - Busca os dispositivos via listDevices ao abrir o diálogo
 * - Tipos permitidos por perfil (MANAGEMENT só Tablet, WEG Notebook/Fone)
 * - Códigos e tipos exibidos de acordo com o perfil
 * - Estados de carregamento, catálogo vazio e erro de carregamento
 * - Alternância entre seleção por caixa e digitação de códigos
 * - Seleção de códigos, validação de dispositivos e status
 * - Envio agrupado por categoria com sucesso: API, toast, fechamento e onUpdated
 * - Envio de códigos digitados respeitando o tipo escolhido
 * - Erros da API (Error e valor genérico)
 * - Estado de salvamento desabilita os controles
 * - Cancelar/fechar limpa o formulário e fecha o diálogo
 */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockUpdate = jest.fn();
const mockList = jest.fn();

jest.mock("@/features/dispositivos/api", () => ({
    listDevices: (...args: unknown[]) => mockList(...args),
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

const CATALOGO = [
    { id: "t1", deviceCategory: "TABLET" as const, serialNumber: "10001" },
    { id: "n1", deviceCategory: "NOTEBOOK" as const, serialNumber: "20001" },
    { id: "h1", deviceCategory: "HEADPHONE" as const, serialNumber: "30001" },
];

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

async function selecionarCodigo(
    user: ReturnType<typeof userEvent.setup>,
    nome: string
) {
    const checkbox = await screen.findByRole("checkbox", { name: nome });
    await user.click(checkbox);
}

beforeEach(() => {
    jest.clearAllMocks();
    mockList.mockResolvedValue(CATALOGO);
    mockUpdate.mockResolvedValue(undefined);
});

// ===========================================================================
// 1. CARREGAMENTO E RENDERIZAÇÃO POR PERFIL
// ===========================================================================
describe("EditarDispositivosDialog — Perfil MANAGEMENT", () => {
    it("mostra o título e a descrição de tablets", async () => {
        renderizar("MANAGEMENT");

        expect(screen.getByRole("heading", { name: "Alterar tablets" })).toBeInTheDocument();
        expect(screen.getByText("Senai - Dispositivos")).toBeInTheDocument();
        await screen.findByRole("checkbox", { name: "10001 - Tablet" });
    });

    it("busca os dispositivos e mostra apenas os tablets", async () => {
        renderizar("MANAGEMENT");

        expect(await screen.findByText("10001")).toBeInTheDocument();
        expect(screen.getByRole("checkbox", { name: "10001 - Tablet" })).toBeInTheDocument();
        expect(screen.queryByText("20001")).not.toBeInTheDocument();
        expect(screen.queryByText("30001")).not.toBeInTheDocument();
        expect(mockList).toHaveBeenCalledTimes(1);
    });

    it("não mostra seletor de tipo, mas mostra status e o aviso", async () => {
        renderizar("MANAGEMENT");

        await screen.findByText("10001");

        expect(screen.queryByLabelText("Tipo de dispositivo")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Disponível" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeInTheDocument();
        expect(screen.getByText(/A alteração só será aplicada/)).toBeInTheDocument();
    });
});

describe("EditarDispositivosDialog — Perfil WEG", () => {
    it("mostra o título e a descrição de dispositivos", async () => {
        renderizar("WEG");

        expect(screen.getByRole("heading", { name: "Alterar dispositivos" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Dispositivos")).toBeInTheDocument();
        await screen.findByRole("checkbox", { name: "20001 - Notebook" });
    });

    it("mostra apenas notebooks e fones, com seus tipos", async () => {
        renderizar("WEG");

        expect(await screen.findByText("20001")).toBeInTheDocument();
        expect(screen.getByText("30001")).toBeInTheDocument();
        expect(screen.queryByText("10001")).not.toBeInTheDocument();

        expect(screen.getByRole("checkbox", { name: "20001 - Notebook" })).toBeInTheDocument();
        expect(
            screen.getByRole("checkbox", { name: "30001 - Fone de ouvido" })
        ).toBeInTheDocument();
    });

    it("permite selecionar todos e limpar a seleção", async () => {
        const user = userEvent.setup();
        renderizar("WEG");

        await screen.findByText("20001");
        await user.click(screen.getByRole("button", { name: "Selecionar todos" }));

        expect(screen.getByRole("checkbox", { name: "20001 - Notebook" })).toBeChecked();
        expect(
            screen.getByRole("checkbox", { name: "30001 - Fone de ouvido" })
        ).toBeChecked();

        await user.click(screen.getByRole("button", { name: "Limpar seleção" }));

        expect(screen.getByRole("checkbox", { name: "20001 - Notebook" })).not.toBeChecked();
        expect(
            screen.getByRole("checkbox", { name: "30001 - Fone de ouvido" })
        ).not.toBeChecked();
    });
});

describe("EditarDispositivosDialog — Sem permissão", () => {
    it("não renderiza nada quando o diálogo está fechado", () => {
        renderizar("WEG", { open: false });

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockList).not.toHaveBeenCalled();
    });
});

describe("EditarDispositivosDialog — Estados da listagem", () => {
    it("mostra o carregamento enquanto busca os dispositivos", async () => {
        mockList.mockReturnValue(new Promise(() => {}));
        renderizar("WEG");

        expect(await screen.findByRole("status")).toHaveTextContent(
            "Carregando dispositivos..."
        );
    });

    it("mostra a mensagem quando não há dispositivos cadastrados", async () => {
        mockList.mockResolvedValue([]);
        renderizar("WEG");

        expect(
            await screen.findByText("Nenhum dispositivo cadastrado para o seu perfil.")
        ).toBeInTheDocument();
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    });

    it("mostra o erro e permite tentar novamente", async () => {
        const user = userEvent.setup();
        mockList.mockRejectedValueOnce(new Error("Catálogo indisponível."));
        renderizar("WEG");

        expect(await screen.findByRole("alert")).toHaveTextContent("Catálogo indisponível.");
        expect(mockList).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

        expect(await screen.findByText("20001")).toBeInTheDocument();
        expect(mockList).toHaveBeenCalledTimes(2);
    });
});

// ===========================================================================
// 2. MODO DE ENTRADA (SELECIONAR / DIGITAR)
// ===========================================================================
describe("EditarDispositivosDialog — Modo de entrada", () => {
    it("alterna entre selecionar dispositivos e digitar códigos", async () => {
        const user = userEvent.setup();
        renderizar("WEG");

        await screen.findByRole("checkbox", { name: "20001 - Notebook" });

        const selecionar = screen.getByRole("button", {
            name: "Selecionar dispositivos",
        });
        const digitar = screen.getByRole("button", { name: "Digitar códigos" });

        expect(selecionar).toHaveAttribute("aria-pressed", "true");
        expect(digitar).toHaveAttribute("aria-pressed", "false");

        await user.click(digitar);

        expect(selecionar).toHaveAttribute("aria-pressed", "false");
        expect(digitar).toHaveAttribute("aria-pressed", "true");
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
        expect(screen.getByLabelText("Tipo de dispositivo")).toBeInTheDocument();
        expect(screen.getByLabelText("Código")).toBeInTheDocument();

        await user.click(selecionar);

        expect(
            screen.getByRole("checkbox", { name: "20001 - Notebook" })
        ).toBeInTheDocument();
        expect(screen.queryByLabelText("Código")).not.toBeInTheDocument();
    });

    it("mantém o salvar desabilitado no modo digitar até preencher tipo e código", async () => {
        const user = userEvent.setup();
        renderizar("WEG");
        await screen.findByText("20001");

        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));

        const salvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(salvar).toBeDisabled();

        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "NOTEBOOK");
        expect(salvar).toBeDisabled();

        await user.type(screen.getByLabelText("Código"), "20001");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));
        expect(salvar).toBeEnabled();
    });

    it("valida tipo, código e status no envio pelo modo digitar", async () => {
        const user = userEvent.setup();
        const { container } = renderizar("WEG");
        await screen.findByText("20001");

        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));
        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByText("Selecione o tipo de dispositivo.")).toBeInTheDocument();
        expect(screen.getByText("Adicione pelo menos um código.")).toBeInTheDocument();
        expect(screen.getByText("Selecione o status.")).toBeInTheDocument();
        expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("envia os códigos digitados agrupados no tipo escolhido", async () => {
        const user = userEvent.setup();
        renderizar("WEG");
        await screen.findByText("20001");

        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));
        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "NOTEBOOK");

        const input = screen.getByLabelText("Código");
        const adicionar = screen.getByRole("button", { name: "Adicionar código" });

        await user.type(input, "20001");
        await user.click(adicionar);
        await user.type(input, "20002");
        await user.click(adicionar);

        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
        expect(mockUpdate).toHaveBeenCalledWith("NOTEBOOK", ["20001", "20002"], true);
    });

    it("usa TABLET fixo no modo digitar do perfil MANAGEMENT", async () => {
        const user = userEvent.setup();
        renderizar("MANAGEMENT");
        await screen.findByText("10001");

        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));

        expect(screen.queryByLabelText("Tipo de dispositivo")).not.toBeInTheDocument();

        await user.type(screen.getByLabelText("Código"), "10001");
        await user.click(screen.getByRole("button", { name: "Adicionar código" }));
        await user.click(screen.getByRole("button", { name: "Indisponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
        expect(mockUpdate).toHaveBeenCalledWith("TABLET", ["10001"], false);
    });
});

// ===========================================================================
// 3. VALIDAÇÃO
// ===========================================================================
describe("EditarDispositivosDialog — Validação", () => {
    it("exige ao menos um dispositivo e um status", async () => {
        const { container } = renderizar("WEG");
        await screen.findByText("20001");

        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByText("Selecione pelo menos um dispositivo.")).toBeInTheDocument();
        expect(screen.getByText("Selecione o status.")).toBeInTheDocument();
        expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("limpa cada erro ao selecionar o dispositivo e o status", async () => {
        const user = userEvent.setup();
        const { container } = renderizar("WEG");
        await screen.findByText("20001");

        fireEvent.submit(container.querySelector("form")!);
        expect(screen.getByText("Selecione pelo menos um dispositivo.")).toBeInTheDocument();

        await selecionarCodigo(user, "20001 - Notebook");
        expect(
            screen.queryByText("Selecione pelo menos um dispositivo.")
        ).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Disponível" }));
        expect(screen.queryByText("Selecione o status.")).not.toBeInTheDocument();
    });

    it("mantém o salvar desabilitado sem seleção", async () => {
        const user = userEvent.setup();
        renderizar("WEG");
        await screen.findByText("20001");

        const salvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(salvar).toBeDisabled();

        await selecionarCodigo(user, "20001 - Notebook");
        expect(salvar).toBeEnabled();
    });
});

// ===========================================================================
// 4. ENVIO
// ===========================================================================
describe("EditarDispositivosDialog — Envio", () => {
    it("envia os tablets selecionados no perfil MANAGEMENT e conclui", async () => {
        const user = userEvent.setup();
        const { onOpenChange, onUpdated } = renderizar("MANAGEMENT");
        await screen.findByText("10001");

        await selecionarCodigo(user, "10001 - Tablet");
        await user.click(screen.getByRole("button", { name: "Indisponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
        expect(mockUpdate).toHaveBeenCalledWith("TABLET", ["10001"], false);
        expect(toast.success).toHaveBeenCalledWith("Dispositivos atualizados com sucesso!");
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(onUpdated).toHaveBeenCalledTimes(1);
    });

    it("agrupa a seleção por tipo no perfil WEG", async () => {
        const user = userEvent.setup();
        renderizar("WEG");
        await screen.findByText("20001");

        await selecionarCodigo(user, "20001 - Notebook");
        await selecionarCodigo(user, "30001 - Fone de ouvido");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(2));
        expect(mockUpdate).toHaveBeenNthCalledWith(1, "NOTEBOOK", ["20001"], true);
        expect(mockUpdate).toHaveBeenNthCalledWith(2, "HEADPHONE", ["30001"], true);
    });

    it("envia mais de um código da mesma categoria em uma única chamada", async () => {
        const user = userEvent.setup();
        mockList.mockResolvedValue([
            ...CATALOGO,
            { id: "n2", deviceCategory: "NOTEBOOK", serialNumber: "20002" },
        ]);
        renderizar("WEG");
        await screen.findByText("20002");

        await selecionarCodigo(user, "20001 - Notebook");
        await selecionarCodigo(user, "20002 - Notebook");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
        expect(mockUpdate).toHaveBeenCalledWith("NOTEBOOK", ["20001", "20002"], true);
    });

    it("mostra a mensagem quando a API responde erro", async () => {
        const user = userEvent.setup();
        mockUpdate.mockRejectedValue(new Error("Dispositivo em uso."));
        const { onOpenChange } = renderizar("MANAGEMENT");
        await screen.findByText("10001");

        await selecionarCodigo(user, "10001 - Tablet");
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
        await screen.findByText("10001");

        await selecionarCodigo(user, "10001 - Tablet");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Erro ao alterar os dispositivos.")
        );
    });
});

// ===========================================================================
// 5. ESTADO DE SALVAMENTO
// ===========================================================================
describe("EditarDispositivosDialog — Salvando", () => {
    it("mostra 'Salvando...' e desabilita os controles", async () => {
        const user = userEvent.setup();
        let resolver!: (valor: unknown) => void;
        mockUpdate.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));
        const { onOpenChange } = renderizar("MANAGEMENT");
        await screen.findByText("10001");

        await selecionarCodigo(user, "10001 - Tablet");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(screen.getByRole("button", { name: "Salvando..." })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();
        expect(screen.getByRole("checkbox", { name: "10001 - Tablet" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeDisabled();

        await act(async () => { resolver(undefined); });

        await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    });
});

// ===========================================================================
// 6. FECHAMENTO
// ===========================================================================
describe("EditarDispositivosDialog — Fechamento", () => {
    it("fecha pelo botão Cancelar e limpa o formulário", async () => {
        const user = userEvent.setup();
        const { onOpenChange } = renderizar("MANAGEMENT");
        await screen.findByText("10001");

        await selecionarCodigo(user, "10001 - Tablet");
        await user.click(screen.getByRole("button", { name: "Disponível" }));

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(screen.getByRole("checkbox", { name: "10001 - Tablet" })).not.toBeChecked();
        expect(screen.getByRole("button", { name: "Disponível" })).toHaveAttribute(
            "aria-pressed",
            "false"
        );
        expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("fecha pelo botão do cabeçalho", async () => {
        const user = userEvent.setup();
        const { onOpenChange } = renderizar("WEG");
        await screen.findByText("20001");

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("fecha quando o diálogo pede para fechar", async () => {
        const user = userEvent.setup();
        const { onOpenChange } = renderizar("WEG");
        await screen.findByText("20001");

        await user.click(screen.getByRole("button", { name: "fechar-dialog" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
    });
});
