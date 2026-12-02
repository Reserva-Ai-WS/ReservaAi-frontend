/**
 * Testes para o componente ModalAlterarSala:
 * - Permissão de acesso (somente WEG) e abertura/fechamento
 * - Carregamento das salas via listarSalas()
 * - Seleção de sala e status (Disponível/Indisponível)
 * - Envio do PATCH /api/salas/:id com { disponivel }
 * - Erros de validação, erros do backend (RFC 7807) e falha de rede
 * - Estado de salvamento e reset ao fechar
 */
import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalAlterarSala } from "@/features/salas/ModalAlterarSala";
import { listarSalas } from "@/features/salas/api";
import type { RoomResponse } from "@/features/salas/types";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mockRefresh }),
}));

jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/features/salas/api", () => ({
    ...jest.requireActual("@/features/salas/api"),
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

function fakeResponse(
    body: string,
    init?: { status?: number; ok?: boolean; contentType?: string }
) {
    const status = init?.status ?? 200;
    const ok = init?.ok ?? (status >= 200 && status < 300);
    return {
        ok,
        status,
        headers: {
            get: (name: string) =>
                name.toLowerCase() === "content-type"
                    ? init?.contentType ?? "application/json"
                    : null,
        },
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const mockList = listarSalas as jest.Mock;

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
describe("ModalAlterarSala — Permissões e Abertura", () => {
    it("não renderiza para perfis diferentes de WEG", () => {
        const { container } = render(
            <ModalAlterarSala open={true} onOpenChange={jest.fn()} role="MANAGEMENT" />
        );

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(mockList).not.toHaveBeenCalled();
    });

    it("não renderiza nem busca salas quando open=false", () => {
        render(<ModalAlterarSala open={false} onOpenChange={jest.fn()} role="WEG" />);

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

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);

        expect(screen.getByRole("heading", { name: "Alterar sala" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Salas")).toBeInTheDocument();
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

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Falha ao carregar as salas.")
        );
        expect(screen.getByLabelText("Sala")).toBeEnabled();
        expect(screen.getByRole("option", { name: "Selecione" })).toBeInTheDocument();
    });

    it("usa mensagem padrão quando o erro de carregamento não é um Error", async () => {
        mockList.mockRejectedValue("falha");

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Erro ao carregar as salas.")
        );
    });
});

// ===========================================================================
// 2. SELEÇÃO DE STATUS
// ===========================================================================
describe("ModalAlterarSala — Seleção de status", () => {
    it("atualiza aria-pressed e a dica conforme o status escolhido", async () => {
        const user = userEvent.setup();

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        const disponivel = screen.getByRole("button", { name: "Disponível" });
        const indisponivel = screen.getByRole("button", { name: "Indisponível" });

        expect(disponivel).toHaveAttribute("aria-pressed", "false");
        expect(indisponivel).toHaveAttribute("aria-pressed", "false");
        expect(
            screen.getByText("O usuário perde o acesso de reservar esta sala")
        ).toBeInTheDocument();

        await user.click(disponivel);
        expect(disponivel).toHaveAttribute("aria-pressed", "true");
        expect(indisponivel).toHaveAttribute("aria-pressed", "false");
        expect(
            screen.getByText("O usuário volta a poder reservar esta sala")
        ).toBeInTheDocument();

        await user.click(indisponivel);
        expect(disponivel).toHaveAttribute("aria-pressed", "false");
        expect(indisponivel).toHaveAttribute("aria-pressed", "true");
    });

    it("impede o envio sem selecionar o status", async () => {
        const user = userEvent.setup();

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(await screen.findByText("Selecione o status.")).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("mantém o envio desabilitado sem sala selecionada", async () => {
        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
    });
});

// ===========================================================================
// 3. ALTERAÇÃO COM SUCESSO
// ===========================================================================
describe("ModalAlterarSala — Alteração com sucesso", () => {
    async function selecionarSalaEStatus(
        user: ReturnType<typeof userEvent.setup>,
        status: "Disponível" | "Indisponível"
    ) {
        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: status }));
    }

    it("envia PATCH disponivel=true e fecha com sucesso", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        render(<ModalAlterarSala open={true} onOpenChange={onOpenChange} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await selecionarSalaEStatus(user, "Disponível");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledWith("/api/salas/101", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ disponivel: true }),
            });
        });
        expect(toast.success).toHaveBeenCalledWith("Sala marcada como disponível.");
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(mockRefresh).toHaveBeenCalled();
    });

    it("envia PATCH disponivel=false e fecha com sucesso", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        render(<ModalAlterarSala open={true} onOpenChange={onOpenChange} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await selecionarSalaEStatus(user, "Indisponível");
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledWith(
                "/api/salas/101",
                expect.objectContaining({ body: JSON.stringify({ disponivel: false }) })
            );
        });
        expect(toast.success).toHaveBeenCalledWith("Sala marcada como indisponível.");
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(mockRefresh).toHaveBeenCalled();
    });

    it("codifica o id da sala na URL do PATCH", async () => {
        const user = userEvent.setup();
        mockList.mockResolvedValue([{ id: "sala 1/2", capacity: 4, location: "Sala Especial" }]);
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala Especial (4 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "sala 1/2");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() =>
            expect(mockFetch).toHaveBeenCalledWith(
                "/api/salas/sala%201%2F2",
                expect.objectContaining({ method: "PATCH" })
            )
        );
    });
});

// ===========================================================================
// 4. ERROS
// ===========================================================================
describe("ModalAlterarSala — Erros", () => {
    async function abrirEEnviar(user: ReturnType<typeof userEvent.setup>) {
        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    }

    it("mapeia o erro do campo 'available' para o status", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({
                    title: "Erro de validação",
                    status: 400,
                    errors: [{ field: "availability", message: "Sala possui reserva ativa." }],
                }),
                { status: 400 }
            )
        );

        await abrirEEnviar(user);

        expect(await screen.findByText("Sala possui reserva ativa.")).toBeInTheDocument();
        expect(toast.success).not.toHaveBeenCalled();
    });

    it("exibe o detail do backend quando não há erro de campo", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ detail: "Não foi possível alterar a sala." }),
                { status: 409 }
            )
        );

        await abrirEEnviar(user);

        expect(await screen.findByText("Não foi possível alterar a sala.")).toBeInTheDocument();
        expect(toast.success).not.toHaveBeenCalled();
    });

    it("usa mensagem padrão quando o problema não traz mensagem", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 500 }));

        await abrirEEnviar(user);

        expect(
            await screen.findByText("Não foi possível alterar a sala.")
        ).toBeInTheDocument();
    });

    it("exibe mensagem de conexão quando o fetch falha", async () => {
        const user = userEvent.setup();
        mockFetch.mockRejectedValue(new Error("network down"));

        await abrirEEnviar(user);

        expect(
            await screen.findByText(
                "Não foi possível conectar ao servidor. Tente novamente em instantes."
            )
        ).toBeInTheDocument();
        expect(toast.success).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 5. ESTADO DE SALVAMENTO E FECHAMENTO
// ===========================================================================
describe("ModalAlterarSala — Salvamento e fechamento", () => {
    it("bloqueia os controles enquanto salva", async () => {
        const user = userEvent.setup();
        let concluir!: (res: unknown) => void;
        mockFetch.mockReturnValue(
            new Promise((resolve) => {
                concluir = resolve;
            })
        );

        render(<ModalAlterarSala open={true} onOpenChange={jest.fn()} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Disponível" }));
        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        expect(screen.getByRole("button", { name: "Salvando..." })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Disponível" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();
        expect(screen.getByLabelText("Sala")).toBeDisabled();

        await act(async () => {
            concluir(fakeResponse("", { status: 204 }));
        });

        await waitFor(() => expect(toast.success).toHaveBeenCalled());
    });

    it("fecha sem enviar ao clicar no X", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(<ModalAlterarSala open={true} onOpenChange={onOpenChange} role="WEG" />);
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });

        await user.selectOptions(screen.getByLabelText("Sala"), "101");
        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(mockFetch).not.toHaveBeenCalled();
        expect(screen.getByLabelText("Sala")).toHaveValue("");
    });

    it("busca a lista novamente ao reabrir", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        const { rerender } = render(
            <ModalAlterarSala open={true} onOpenChange={onOpenChange} role="WEG" />
        );
        await screen.findByRole("option", { name: "Sala de Reunião A (10 pessoas)" });
        expect(mockList).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        rerender(<ModalAlterarSala open={false} onOpenChange={onOpenChange} role="WEG" />);
        rerender(<ModalAlterarSala open={true} onOpenChange={onOpenChange} role="WEG" />);

        await waitFor(() => expect(mockList).toHaveBeenCalledTimes(2));
    });
});
