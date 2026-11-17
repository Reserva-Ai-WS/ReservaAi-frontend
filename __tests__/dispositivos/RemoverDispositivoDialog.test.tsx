/**
 * Testes para o componente RemoverDispositivoDialog:
 * - Renderização por perfil (MANAGEMENT -> "Remover tablets"; WEG -> "Remover dispositivos")
 * - Visibilidade de categorias permitidas no modo digitar
 * - Campo de tipo primeiro e status atual de cada dispositivo listado
 * - Alternância entre seleção por caixa e digitação de códigos
 * - Desabilitação do botão Salvar enquanto não houver dispositivos/códigos
 * - Chamada de removeDevices() com códigos higienizados e agrupados por categoria
 * - Estados de carregamento, catálogo vazio e erro com nova tentativa
 * - Tratamento de feedback com sonner toast (sucesso e erro)
 */
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

const mockListDevices = jest.fn();

jest.mock("@/features/dispositivos/api", () => ({
    listDevices: (...args: unknown[]) => mockListDevices(...args),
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

const CATALOGO = [
    { id: "t1", deviceCategory: "TABLET" as const, serialNumber: "10001", available: true },
    { id: "n1", deviceCategory: "NOTEBOOK" as const, serialNumber: "20001", available: true },
    { id: "h1", deviceCategory: "HEADPHONE" as const, serialNumber: "30001", available: false },
];

async function escolherTipo(
    user: ReturnType<typeof userEvent.setup>,
    tipo: "NOTEBOOK" | "HEADPHONE" | "TABLET"
) {
    await user.selectOptions(await screen.findByLabelText(/tipo de dispositivo/i), tipo);
}

beforeEach(() => {
    jest.clearAllMocks();
    mockListDevices.mockResolvedValue(CATALOGO);
    mockRemoveDevices.mockResolvedValue(undefined);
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

    it("MANAGEMENT: exibe título 'Remover tablets' e lista apenas tablets", async () => {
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
        expect(
            await screen.findByRole("checkbox", { name: "10001 - Tablet" })
        ).toBeInTheDocument();
        expect(screen.queryByText("20001")).not.toBeInTheDocument();
        expect(screen.queryByText("30001")).not.toBeInTheDocument();
    });

    it("WEG: exibe título 'Remover dispositivos' e select com Notebook e Fone de ouvido", async () => {
        const user = userEvent.setup();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        expect(screen.getByRole("heading", { name: "Remover dispositivos" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Dispositivos")).toBeInTheDocument();

        await screen.findByLabelText(/tipo de dispositivo/i);
        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));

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
// 1b. TIPO PRIMEIRO E STATUS DE CADA DISPOSITIVO
// ===========================================================================
describe("RemoverDispositivoDialog — Tipo primeiro e status", () => {
    it("oferece só notebook e fone e não lista nada antes de escolher o tipo", async () => {
        render(
            <RemoverDispositivosDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        const seletor = await screen.findByLabelText(/tipo de dispositivo/i);
        expect(
            within(seletor).getAllByRole("option").map((option) => option.textContent)
        ).toEqual(["Selecione", "Notebook", "Fone de ouvido"]);

        expect(
            await screen.findByText("Selecione o tipo de dispositivo para ver os códigos.")
        ).toBeInTheDocument();
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Selecionar todos" })).not.toBeInTheDocument();
    });

    it("lista só os dispositivos do tipo escolhido, cada um com o status atual", async () => {
        const user = userEvent.setup();
        mockListDevices.mockResolvedValue([
            ...CATALOGO,
            { id: "n2", deviceCategory: "NOTEBOOK", serialNumber: "20002", available: false },
        ]);
        render(
            <RemoverDispositivosDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        await escolherTipo(user, "NOTEBOOK");
        await screen.findByText("20002");

        expect(screen.queryByText("30001")).not.toBeInTheDocument();
        expect(screen.getByTestId("status-20001")).toHaveTextContent("Disponível");
        expect(screen.getByTestId("status-20002")).toHaveTextContent("Indisponível");

        await escolherTipo(user, "HEADPHONE");
        expect(await screen.findByTestId("status-30001")).toHaveTextContent("Indisponível");
        expect(screen.queryByText("20001")).not.toBeInTheDocument();
    });

    it("seleciona todos do tipo escolhido e limpa a seleção ao trocar de tipo", async () => {
        const user = userEvent.setup();
        render(
            <RemoverDispositivosDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        await escolherTipo(user, "NOTEBOOK");
        await user.click(await screen.findByRole("button", { name: "Selecionar todos" }));
        expect(screen.getByRole("checkbox", { name: "20001 - Notebook" })).toBeChecked();

        const salvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(salvar).toBeEnabled();

        await escolherTipo(user, "HEADPHONE");
        await screen.findByText("30001");
        expect(salvar).toBeDisabled();
    });

    it("exige o tipo ao enviar sem escolher", async () => {
        const { container } = render(
            <RemoverDispositivosDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );
        await screen.findByLabelText(/tipo de dispositivo/i);

        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByText("Selecione o tipo de dispositivo.")).toBeInTheDocument();
        expect(mockRemoveDevices).not.toHaveBeenCalled();
    });

    it("MANAGEMENT vê os tablets com status sem escolher tipo", async () => {
        render(
            <RemoverDispositivosDialog open={true} onOpenChange={jest.fn()} role="MANAGEMENT" />
        );

        expect(await screen.findByTestId("status-10001")).toHaveTextContent("Disponível");
    });
});

// ===========================================================================
// 2. MODO DE ENTRADA (SELECIONAR / DIGITAR)
// ===========================================================================
describe("RemoverDispositivoDialog — Modo de entrada", () => {
    it("alterna entre selecionar dispositivos e digitar códigos", async () => {
        const user = userEvent.setup();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        await escolherTipo(user, "NOTEBOOK");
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
        expect(screen.getByLabelText(/tipo de dispositivo/i)).toBeInTheDocument();
        expect(screen.getByLabelText("Código")).toBeInTheDocument();

        await user.click(selecionar);

        expect(
            screen.getByRole("checkbox", { name: "20001 - Notebook" })
        ).toBeInTheDocument();
        expect(screen.queryByLabelText("Código")).not.toBeInTheDocument();
    });

    it("mantém o salvar desabilitado no modo digitar até preencher tipo e código", async () => {
        const user = userEvent.setup();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        await screen.findByLabelText(/tipo de dispositivo/i);
        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));

        const salvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(salvar).toBeDisabled();

        await user.selectOptions(screen.getByLabelText(/tipo de dispositivo/i), "NOTEBOOK");
        expect(salvar).toBeDisabled();

        await user.type(screen.getByLabelText("Código"), "20001");
        await user.click(screen.getByRole("button", { name: /adicionar código/i }));
        expect(salvar).toBeEnabled();
    });
});

// ===========================================================================
// 3. VALIDAÇÕES E SUBMISSÃO
// ===========================================================================
describe("RemoverDispositivoDialog — Validações e Submissão", () => {
    it("mantém o botão 'Salvar alterações' desabilitado enquanto nada for selecionado", async () => {
        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="MANAGEMENT"
            />
        );

        await screen.findByRole("checkbox", { name: "10001 - Tablet" });

        const botaoSalvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(botaoSalvar).toBeDisabled();
    });

    it("remove tablets com sucesso para o perfil MANAGEMENT pela seleção", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        const onRemoved = jest.fn();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={onOpenChange}
                onRemoved={onRemoved}
                role="MANAGEMENT"
            />
        );

        const checkbox = await screen.findByRole("checkbox", {
            name: "10001 - Tablet",
        });
        await user.click(checkbox);

        const botaoSalvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(botaoSalvar).toBeEnabled();
        await user.click(botaoSalvar);

        await waitFor(() => {
            expect(mockRemoveDevices).toHaveBeenCalledWith("TABLET", ["10001"]);
            expect(toast.success).toHaveBeenCalledWith("Dispositivos removidos com sucesso!");
            expect(onOpenChange).toHaveBeenCalledWith(false);
            expect(onRemoved).toHaveBeenCalled();
        });
    });

    it("remove na categoria do tipo escolhido no perfil WEG", async () => {
        const user = userEvent.setup();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        await escolherTipo(user, "HEADPHONE");
        await user.click(
            await screen.findByRole("checkbox", { name: "30001 - Fone de ouvido" })
        );
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockRemoveDevices).toHaveBeenCalledTimes(1));
        expect(mockRemoveDevices).toHaveBeenCalledWith("HEADPHONE", ["30001"]);
    });

    it("remove fones de ouvido digitando os códigos no perfil WEG", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={onOpenChange}
                role="WEG"
            />
        );

        await screen.findByLabelText(/tipo de dispositivo/i);
        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));
        await user.selectOptions(screen.getByLabelText(/tipo de dispositivo/i), "HEADPHONE");

        const inputCodigo = screen.getByPlaceholderText(/digite o código/i);
        await user.type(inputCodigo, "98765");
        await user.click(screen.getByRole("button", { name: /adicionar código/i }));

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockRemoveDevices).toHaveBeenCalledWith("HEADPHONE", ["98765"]);
            expect(toast.success).toHaveBeenCalledWith("Dispositivos removidos com sucesso!");
            expect(onOpenChange).toHaveBeenCalledWith(false);
        });
    });

    it("valida tipo e código no envio pelo modo digitar", async () => {
        const user = userEvent.setup();
        const { container } = render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        await screen.findByLabelText(/tipo de dispositivo/i);
        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));
        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByText("Selecione o tipo de dispositivo.")).toBeInTheDocument();
        expect(screen.getByText("Adicione pelo menos um código.")).toBeInTheDocument();
        expect(mockRemoveDevices).not.toHaveBeenCalled();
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

        await screen.findByRole("checkbox", { name: "10001 - Tablet" });
        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));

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

// ===========================================================================
// 4. ESTADOS DA LISTAGEM
// ===========================================================================
describe("RemoverDispositivoDialog — Estados da listagem", () => {
    it("mostra o carregamento enquanto busca os dispositivos", async () => {
        mockListDevices.mockReturnValue(new Promise(() => {}));

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        expect(await screen.findByRole("status")).toHaveTextContent(
            "Carregando dispositivos..."
        );
    });

    it("mostra a mensagem quando não há dispositivos cadastrados", async () => {
        mockListDevices.mockResolvedValue([]);

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        expect(
            await screen.findByText("Nenhum dispositivo cadastrado para o seu perfil.")
        ).toBeInTheDocument();
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    });

    it("mostra o erro e permite tentar novamente", async () => {
        const user = userEvent.setup();
        mockListDevices.mockRejectedValueOnce(new Error("Catálogo indisponível."));

        render(
            <RemoverDispositivosDialog
                open={true}
                onOpenChange={jest.fn()}
                role="WEG"
            />
        );

        expect(await screen.findByRole("alert")).toHaveTextContent("Catálogo indisponível.");
        expect(mockListDevices).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

        await escolherTipo(user, "NOTEBOOK");
        expect(await screen.findByText("20001")).toBeInTheDocument();
        expect(mockListDevices).toHaveBeenCalledTimes(2);
    });
});
