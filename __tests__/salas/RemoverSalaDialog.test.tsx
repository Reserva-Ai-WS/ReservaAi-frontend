/**
 * Testes para o componente RemoverSalaDialog:
 * - Permissão de acesso (somente WEG) e abertura/fechamento
 * - Carregamento das salas via roomsApi.list()
 * - Remoção via roomsApi.remove() com o id selecionado
 * - Notificações de sucesso/erro, callbacks e estado de salvamento
 * - Reset do formulário ao fechar
 */
import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RemoverSalaDialog } from "@/features/salas/RemoverSalaDialog";
import { roomsApi, type RoomResponse } from "@/features/salas/RoomsAPI";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/features/salas/RoomsAPI", () => ({
    roomsApi: {
        list: jest.fn(),
        create: jest.fn(),
        remove: jest.fn(),
    },
}));

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

const mockList = roomsApi.list as jest.Mock;
const mockRemove = roomsApi.remove as jest.Mock;

const salas: RoomResponse[] = [
    { id: "101", capacity: 10, location: "Sala de Reunião A" },
    { id: "202", capacity: 50, location: "Auditório" },
];

beforeEach(() => {
    jest.clearAllMocks();
    mockList.mockResolvedValue(salas);
});

// ===========================================================================
// 1. PERMISSÕES E ABERTURA
// ===========================================================================
describe("RemoverSalaDialog — Permissões e Abertura", () => {
    it("não renderiza para perfis diferentes de WEG", () => {
        const { container } = render(
            <RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="MANAGEMENT" />
        );

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockList).not.toHaveBeenCalled();
    });

    it("não renderiza nem busca salas quando open=false", () => {
        render(<RemoverSalaDialog open={false} onOpenChange={jest.fn()} role="WEG" />);

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockList).not.toHaveBeenCalled();
    });

    it("busca as salas ao abrir e exibe o estado de carregamento", async () => {
        let concluir!: (lista: RoomResponse[]) => void;
        mockList.mockReturnValue(
            new Promise<RoomResponse[]>((resolve) => {
                concluir = resolve;
            })
        );

        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);

        expect(screen.getByRole("heading", { name: "Remover sala" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Salas")).toBeInTheDocument();
        expect(
            screen.getByText(/a sala removida deixará de aparecer para reserva/i)
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Sala")).toBeDisabled();
        expect(screen.getByRole("option", { name: "Carregando salas..." })).toBeInTheDocument();

        await act(async () => {
            concluir(salas);
        });

        expect(screen.getByLabelText("Sala")).toBeEnabled();
        expect(
            await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" })
        ).toBeInTheDocument();
        expect(screen.getByRole("option", { name: "Auditório (50 pessoas)" })).toBeInTheDocument();
    });

    it("exibe toast e libera o select quando o carregamento falha", async () => {
        mockList.mockRejectedValue(new Error("Falha ao carregar as salas."));

        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Falha ao carregar as salas.")
        );
        expect(screen.getByLabelText("Sala")).toBeEnabled();
        expect(screen.getByRole("option", { name: "Selecione" })).toBeInTheDocument();
    });

    it("usa mensagem padrão quando o erro de carregamento não é um Error", async () => {
        mockList.mockRejectedValue("falha");

        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Erro ao carregar as salas.")
        );
    });
});

// ===========================================================================
// 2. REMOÇÃO
// ===========================================================================
describe("RemoverSalaDialog — Remoção", () => {
    it("mantém o botão Remover desabilitado sem sala selecionada", async () => {
        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        expect(screen.getByRole("button", { name: "Remover sala" })).toBeDisabled();
    });

    it("remove a sala selecionada e dispara os callbacks", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        const onRemoved = jest.fn();
        mockRemove.mockResolvedValue(undefined);

        render(
            <RemoverSalaDialog
                open={true}
                onOpenChange={onOpenChange}
                onRemoved={onRemoved}
                role="WEG"
            />
        );
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        expect(screen.getByRole("button", { name: "Remover sala" })).toBeEnabled();
        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        await waitFor(() => expect(mockRemove).toHaveBeenCalledWith("101"));
        expect(toast.success).toHaveBeenCalledWith("Sala removida com sucesso!");
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(onRemoved).toHaveBeenCalledTimes(1);
    });

    it("limpa a seleção após remover", async () => {
        const user = userEvent.setup();
        mockRemove.mockResolvedValue(undefined);

        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "202");
        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        await waitFor(() => expect(screen.getByLabelText("Sala")).toHaveValue(""));
    });

    it("exibe a mensagem do Error quando a API rejeita", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        const onRemoved = jest.fn();
        mockRemove.mockRejectedValue(new Error("A sala possui reservas ativas."));

        render(
            <RemoverSalaDialog
                open={true}
                onOpenChange={onOpenChange}
                onRemoved={onRemoved}
                role="WEG"
            />
        );
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("A sala possui reservas ativas.")
        );
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(onRemoved).not.toHaveBeenCalled();
        expect(screen.getByLabelText("Sala")).toHaveValue("101");
    });

    it("usa mensagem padrão quando o erro não é um Error", async () => {
        const user = userEvent.setup();
        mockRemove.mockRejectedValue("falha");

        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Erro ao remover a sala.")
        );
    });

    it("bloqueia os controles enquanto remove", async () => {
        const user = userEvent.setup();
        let concluir!: () => void;
        mockRemove.mockReturnValue(
            new Promise<void>((resolve) => {
                concluir = resolve;
            })
        );

        render(<RemoverSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Remover sala" }));

        expect(screen.getByRole("button", { name: "Removendo..." })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();
        expect(screen.getByLabelText("Sala")).toBeDisabled();

        await act(async () => {
            concluir();
        });

        await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });
});

// ===========================================================================
// 3. FECHAMENTO
// ===========================================================================
describe("RemoverSalaDialog — Fechamento", () => {
    it("fecha sem remover ao clicar no X e limpa a seleção", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(<RemoverSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(mockRemove).not.toHaveBeenCalled();
        expect(screen.getByLabelText("Sala")).toHaveValue("");
    });

    it("fecha sem remover ao clicar em Cancelar", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(<RemoverSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(mockRemove).not.toHaveBeenCalled();
    });

    it("busca a lista novamente ao reabrir", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        const { rerender } = render(
            <RemoverSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />
        );
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });
        expect(mockList).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        rerender(<RemoverSalaDialog open={false} onOpenChange={onOpenChange} role="WEG" />);
        rerender(<RemoverSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />);

        await waitFor(() => expect(mockList).toHaveBeenCalledTimes(2));
    });
});
