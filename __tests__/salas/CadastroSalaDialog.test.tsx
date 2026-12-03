/**
 * Testes para o componente CadastroSalaDialog:
 * - Restrição de perfil (somente WEG renderiza/gerencia salas)
 * - Renderização de título, campos e aviso
 * - Habilitação do botão Salvar apenas com sala e capacidade válidas
 * - Cadastro com sucesso (payload higienizado, toast, onOpenChange e onCreated)
 * - Tratamento de erros com sonner toast
 * - Nome da sala único: checagem com as salas existentes e 409 da API no campo
 * - Estado de salvamento e fechamento/reset do formulário
 */
import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CadastroSalaDialog } from "@/features/salas/CadastroSalaDialog";
import { cadastrarSala, listarSalas } from "@/features/salas/api";
import { ApiError } from "@/lib/problem";
import type { RoomResponse } from "@/features/salas/types";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/features/salas/api", () => ({
    cadastrarSala: jest.fn(),
    listarSalas: jest.fn(),
}));

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

const mockCreate = cadastrarSala as jest.Mock;
const mockList = listarSalas as jest.Mock;

const novaSala: RoomResponse = {
    id: "room-1",
    capacity: 30,
    location: "Sala de Conectividade",
};

beforeEach(() => {
    jest.clearAllMocks();
    mockList.mockResolvedValue([]);
});

// ===========================================================================
// 1. PERMISSÕES E RENDERIZAÇÃO
// ===========================================================================
describe("CadastroSalaDialog — Permissões e Renderização", () => {
    it("não renderiza para perfis diferentes de WEG", () => {
        const { container } = render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="MANAGEMENT" />
        );

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("não renderiza quando open=false", () => {
        render(
            <CadastroSalaDialog open={false} onOpenChange={jest.fn()} role="WEG" />
        );

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza título, campos e aviso para WEG", () => {
        render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        expect(screen.getByRole("heading", { name: "Cadastrar sala" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Salas")).toBeInTheDocument();
        expect(screen.getByLabelText("Sala")).toBeInTheDocument();
        expect(screen.getByLabelText("Capacidade")).toBeInTheDocument();
        expect(
            screen.getByText(/qualquer usuário poderá reservar essa sala/i)
        ).toBeInTheDocument();
    });
});

// ===========================================================================
// 2. VALIDAÇÃO DO FORMULÁRIO
// ===========================================================================
describe("CadastroSalaDialog — Validação do formulário", () => {
    it("mantém o botão Salvar desabilitado até preencher sala e capacidade válidas", async () => {
        const user = userEvent.setup();

        render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        const salvar = screen.getByRole("button", { name: "Salvar alterações" });
        expect(salvar).toBeDisabled();

        await user.type(screen.getByLabelText("Sala"), "   ");
        expect(salvar).toBeDisabled();

        await user.clear(screen.getByLabelText("Sala"));
        await user.type(screen.getByLabelText("Sala"), "Sala de Reunião");
        expect(salvar).toBeDisabled();

        await user.type(screen.getByLabelText("Capacidade"), "0");
        expect(salvar).toBeDisabled();

        await user.clear(screen.getByLabelText("Capacidade"));
        await user.type(screen.getByLabelText("Capacidade"), "12");
        expect(salvar).toBeEnabled();
    });

    it("não chama a API enquanto o formulário está inválido", async () => {
        const user = userEvent.setup();

        render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(mockCreate).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 3. CADASTRO
// ===========================================================================
describe("CadastroSalaDialog — Cadastro", () => {
    it("cadastra a sala com os dados higienizados e dispara os callbacks", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        const onCreated = jest.fn();
        mockCreate.mockResolvedValue(novaSala);

        render(
            <CadastroSalaDialog
                open={true}
                onOpenChange={onOpenChange}
                onCreated={onCreated}
                role="WEG"
            />
        );

        await user.type(screen.getByLabelText("Sala"), "  Sala de Conectividade  ");
        await user.type(screen.getByLabelText("Capacidade"), "30");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockCreate).toHaveBeenCalledWith({
                capacity: 30,
                location: "Sala de Conectividade",
            });
        });
        expect(toast.success).toHaveBeenCalledWith("Sala cadastrada com sucesso!");
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(onCreated).toHaveBeenCalledTimes(1);
    });

    it("limpa os campos após o cadastro", async () => {
        const user = userEvent.setup();
        mockCreate.mockResolvedValue(novaSala);

        render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        await user.type(screen.getByLabelText("Sala"), "Sala X");
        await user.type(screen.getByLabelText("Capacidade"), "8");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(screen.getByLabelText("Sala")).toHaveValue(""));
        expect(screen.getByLabelText("Capacidade")).toHaveValue(null);
    });

    it("exibe a mensagem do Error quando a API rejeita", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        mockCreate.mockRejectedValue(new Error("Já existe uma sala com esse nome."));

        render(
            <CadastroSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />
        );

        await user.type(screen.getByLabelText("Sala"), "Sala Duplicada");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Já existe uma sala com esse nome.")
        );
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(screen.getByLabelText("Sala")).toHaveValue("Sala Duplicada");
    });

    it("usa mensagem padrão quando o erro não é um Error", async () => {
        const user = userEvent.setup();
        mockCreate.mockRejectedValue("falha inesperada");

        render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        await user.type(screen.getByLabelText("Sala"), "Sala X");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Erro ao cadastrar a sala.")
        );
    });

    it("bloqueia os controles enquanto salva", async () => {
        const user = userEvent.setup();
        let concluir!: (sala: RoomResponse) => void;
        mockCreate.mockReturnValue(
            new Promise<RoomResponse>((resolve) => {
                concluir = resolve;
            })
        );

        render(
            <CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />
        );

        await user.type(screen.getByLabelText("Sala"), "Sala X");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        const salvando = screen.getByRole("button", { name: "Cadastrando..." });
        expect(salvando).toBeDisabled();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();
        expect(screen.getByLabelText("Sala")).toBeDisabled();
        expect(screen.getByLabelText("Capacidade")).toBeDisabled();

        await act(async () => {
            concluir(novaSala);
        });

        await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });
});

// ===========================================================================
// 4. FECHAMENTO
// ===========================================================================
describe("CadastroSalaDialog — Fechamento", () => {
    it("fecha e limpa os campos ao clicar no X", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <CadastroSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />
        );

        await user.type(screen.getByLabelText("Sala"), "Sala X");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(screen.getByLabelText("Sala")).toHaveValue("");
        expect(screen.getByLabelText("Capacidade")).toHaveValue(null);
        expect(mockCreate).not.toHaveBeenCalled();
    });

    it("fecha e limpa os campos ao clicar em Cancelar", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <CadastroSalaDialog open={true} onOpenChange={onOpenChange} role="WEG" />
        );

        await user.type(screen.getByLabelText("Sala"), "Sala X");
        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(screen.getByLabelText("Sala")).toHaveValue("");
    });
});

// ===========================================================================
// NOME DA SALA ÚNICO
// ===========================================================================
describe("CadastroSalaDialog — Nome único", () => {
    it("bloqueia nome igual a uma sala existente, ignorando maiúsculas e espaços", async () => {
        const user = userEvent.setup();
        mockList.mockResolvedValue([novaSala]);

        render(<CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);
        await waitFor(() => expect(mockList).toHaveBeenCalledTimes(1));

        await user.type(screen.getByLabelText("Sala"), "  sala de   CONECTIVIDADE ");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(await screen.findByText("Já existe uma sala com este nome.")).toBeInTheDocument();
        expect(mockCreate).not.toHaveBeenCalled();
    });

    it("limpa o erro ao alterar o nome", async () => {
        const user = userEvent.setup();
        mockList.mockResolvedValue([novaSala]);

        render(<CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);
        await waitFor(() => expect(mockList).toHaveBeenCalledTimes(1));

        await user.type(screen.getByLabelText("Sala"), "Sala de Conectividade");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
        await screen.findByText("Já existe uma sala com este nome.");

        await user.type(screen.getByLabelText("Sala"), " 2");

        expect(screen.queryByText("Já existe uma sala com este nome.")).not.toBeInTheDocument();
    });

    it("mostra o 409 da API no campo Sala, sem toast", async () => {
        const user = userEvent.setup();
        mockCreate.mockRejectedValue(new ApiError("Sala já cadastrada.", 409, { status: 409 }));

        render(<CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);

        await user.type(screen.getByLabelText("Sala"), "Sala Nova");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(await screen.findByText("Sala já cadastrada.")).toBeInTheDocument();
        expect(toast.error).not.toHaveBeenCalled();
    });

    it("continua funcionando quando a lista de salas não carrega", async () => {
        const user = userEvent.setup();
        mockList.mockRejectedValue(new Error("falha"));
        mockCreate.mockResolvedValue(novaSala);

        render(<CadastroSalaDialog open={true} onOpenChange={jest.fn()} role="WEG" />);

        await user.type(screen.getByLabelText("Sala"), "Sala Nova");
        await user.type(screen.getByLabelText("Capacidade"), "10");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    });
});
