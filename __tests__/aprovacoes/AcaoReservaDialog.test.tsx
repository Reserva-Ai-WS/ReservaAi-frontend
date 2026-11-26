/**
 * Testes para src/features/aprovacoes/AcaoReservaDialog.tsx:
 * - Alvo nulo não renderiza nada
 * - Textos e campos por ação (aprovar, recusar, cancelar)
 * - Recusa exige motivo e envia { motivo } no corpo
 * - PATCH para /api/reservas/{segmento}/{id}/{acao} com id codificado
 * - Sucesso: toast + onConcluida; erro RFC 7807 e erro de conexão
 * - Estado "enviando" desabilita os botões
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReservaAprovacao } from "@/features/aprovacoes/types";

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

import { AcaoReservaDialog } from "@/features/aprovacoes/AcaoReservaDialog";
import { toast } from "sonner";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

function fakeResponse(body: string, init?: { status?: number }) {
    const status = init?.status ?? 200;
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: { get: () => "application/json" },
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

function reserva(over: Partial<ReservaAprovacao> = {}): ReservaAprovacao {
    return {
        id: "res-1",
        tipo: "SALA",
        recurso: "Sala de Reunião A",
        quantidade: null,
        inicio: "2026-06-15T11:00:00.000Z",
        fim: "2026-06-15T13:00:00.000Z",
        solicitanteNome: "Ana Souza",
        solicitanteCargo: "Analista",
        finalidade: "Treinamento",
        preAprovadaSenai: true,
        ...over,
    };
}

function renderDialog(
    acao: "APROVAR" | "RECUSAR" | "CANCELAR",
    r: ReservaAprovacao = reserva()
) {
    const onClose = jest.fn();
    const onConcluida = jest.fn();
    const { unmount } = render(
        <AcaoReservaDialog
            alvo={{ reserva: r, acao }}
            onClose={onClose}
            onConcluida={onConcluida}
        />
    );
    return { onClose, onConcluida, unmount };
}

function urlChamada() {
    return mockFetch.mock.calls[0][0] as string;
}

beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue(fakeResponse("{}"));
});

// ===========================================================================
// 1. RENDERIZAÇÃO
// ===========================================================================
describe("AcaoReservaDialog — Renderização", () => {
    it("não renderiza nada quando alvo é null", () => {
        render(<AcaoReservaDialog alvo={null} onClose={jest.fn()} onConcluida={jest.fn()} />);

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("mostra os dados da reserva ao aprovar", () => {
        renderDialog("APROVAR");

        expect(screen.getByRole("heading", { name: "Aprovar reserva?" })).toBeInTheDocument();
        expect(
            screen.getByText(/A reserva será confirmada para Ana Souza/)
        ).toBeInTheDocument();
        expect(screen.getByText("Sala de Reunião A (Sala)")).toBeInTheDocument();
        expect(screen.getByText("15/06/2026 · 08:00 às 10:00")).toBeInTheDocument();
        expect(screen.getByText("Ana Souza · Analista")).toBeInTheDocument();
        expect(screen.getByText("Treinamento")).toBeInTheDocument();
        expect(screen.queryByLabelText(/motivo da recusa/i)).not.toBeInTheDocument();
    });

    it("não mostra a quantidade quando a reserva é de sala", () => {
        renderDialog("APROVAR", reserva({ quantidade: null }));

        expect(screen.queryByText("Quantidade")).not.toBeInTheDocument();
    });

    it("mostra a quantidade quando a reserva é de dispositivo", () => {
        renderDialog(
            "APROVAR",
            reserva({ tipo: "NOTEBOOK", quantidade: 3, preAprovadaSenai: false })
        );

        expect(screen.getByText("Quantidade")).toBeInTheDocument();
        expect(screen.getByText("3")).toBeInTheDocument();
        expect(screen.getByText(/\(Notebook\)/)).toBeInTheDocument();
    });

    it("usa 'Não informada' quando a finalidade está vazia", () => {
        renderDialog("APROVAR", reserva({ finalidade: null }));

        expect(screen.getByText("Não informada")).toBeInTheDocument();
    });

    it("mostra o motivo da recusa apenas na ação de recusar", () => {
        renderDialog("RECUSAR");

        expect(screen.getByRole("heading", { name: "Recusar reserva?" })).toBeInTheDocument();
        expect(
            screen.getByText(/Ana Souza será informado\(a\) da recusa/)
        ).toBeInTheDocument();
        expect(screen.getByLabelText(/motivo da recusa/i)).toBeInTheDocument();
    });

    it("mostra a descrição da ação de cancelar sem campo de motivo", () => {
        renderDialog("CANCELAR");

        expect(screen.getByRole("heading", { name: "Cancelar reserva" })).toBeInTheDocument();
        expect(screen.getByText("O usuário não poderá usar a sala na data escolhida")).toBeInTheDocument();
        expect(screen.queryByLabelText(/motivo da recusa/i)).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 2. APROVAR
// ===========================================================================
describe("AcaoReservaDialog — Aprovar", () => {
    it("envia PATCH sem corpo e conclui com sucesso", async () => {
        const user = userEvent.setup();
        const { onConcluida } = renderDialog("APROVAR");

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        await waitFor(() => expect(onConcluida).toHaveBeenCalledTimes(1));
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/salas/res-1/aprovar",
            expect.objectContaining({ method: "PATCH", body: "{}" })
        );
        expect(toast.success).toHaveBeenCalledWith("Reserva aprovada.");
    });

    it.each([
        ["TABLET", "/api/reservas/tablets/res-1/aprovar"],
        ["NOTEBOOK", "/api/reservas/notebooks/res-1/aprovar"],
        ["HEADPHONE", "/api/reservas/headphones/res-1/aprovar"],
    ])("usa o segmento correto para %s", async (tipo, url) => {
        const user = userEvent.setup();
        renderDialog("APROVAR", reserva({ tipo: tipo as ReservaAprovacao["tipo"] }));

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        await waitFor(() => expect(mockFetch).toHaveBeenCalled());
        expect(urlChamada()).toBe(url);
    });
});

// ===========================================================================
// 3. RECUSAR
// ===========================================================================
describe("AcaoReservaDialog — Recusar", () => {
    it("exige o motivo antes de chamar a API", async () => {
        const user = userEvent.setup();
        renderDialog("RECUSAR");

        await user.click(screen.getByRole("button", { name: "Recusar" }));

        expect(
            screen.getByRole("alert")
        ).toHaveTextContent("Informe o motivo da recusa.");
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("envia o motivo sem espaços extras", async () => {
        const user = userEvent.setup();
        const { onConcluida } = renderDialog("RECUSAR");

        await user.type(screen.getByLabelText(/motivo da recusa/i), "  Sala em manutenção  ");
        await user.click(screen.getByRole("button", { name: "Recusar" }));

        await waitFor(() => expect(onConcluida).toHaveBeenCalledTimes(1));
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/salas/res-1/recusar",
            expect.objectContaining({
                method: "PATCH",
                body: JSON.stringify({ motivo: "Sala em manutenção" }),
            })
        );
        expect(toast.success).toHaveBeenCalledWith("Reserva recusada.");
    });

    it("limpa o erro do motivo ao digitar", async () => {
        const user = userEvent.setup();
        renderDialog("RECUSAR");

        await user.click(screen.getByRole("button", { name: "Recusar" }));
        expect(screen.getByRole("alert")).toBeInTheDocument();

        await user.type(screen.getByLabelText(/motivo da recusa/i), "Sem equipamento");

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});

// ===========================================================================
// 4. CANCELAR
// ===========================================================================
describe("AcaoReservaDialog — Cancelar", () => {
    it("envia PATCH para o caminho de cancelamento", async () => {
        const user = userEvent.setup();
        const { onConcluida } = renderDialog("CANCELAR");

        await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

        await waitFor(() => expect(onConcluida).toHaveBeenCalledTimes(1));
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/salas/res-1/cancelar",
            expect.objectContaining({ method: "PATCH", body: "{}" })
        );
        expect(toast.success).toHaveBeenCalledWith("Reserva cancelada.");
    });
});

// ===========================================================================
// 5. ERROS E ESTADOS
// ===========================================================================
describe("AcaoReservaDialog — Erros e estado de envio", () => {
    it("codifica o id na URL", async () => {
        const user = userEvent.setup();
        renderDialog("APROVAR", reserva({ id: "res 1/2" }));

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        await waitFor(() => expect(mockFetch).toHaveBeenCalled());
        expect(urlChamada()).toBe("/api/reservas/salas/res%201%2F2/aprovar");
    });

    it("mostra a mensagem do problema e não conclui quando o backend falha", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ title: "Conflito", detail: "Reserva já aprovada." }),
                { status: 409 }
            )
        );
        const { onConcluida } = renderDialog("APROVAR");

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Reserva já aprovada.");
        expect(toast.success).not.toHaveBeenCalled();
        expect(onConcluida).not.toHaveBeenCalled();
    });

    it("usa a mensagem padrão quando o erro não tem detalhe", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(fakeResponse("", { status: 500 }));
        renderDialog("APROVAR");

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível concluir a ação."
        );
    });

    it("avisa quando não consegue conectar ao servidor", async () => {
        const user = userEvent.setup();
        mockFetch.mockRejectedValue(new TypeError("Failed to fetch"));
        renderDialog("APROVAR");

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível conectar ao servidor."
        );
    });

    it("mostra o estado de envio e desabilita os botões", async () => {
        const user = userEvent.setup();
        let resolver!: (valor: unknown) => void;
        mockFetch.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));

        renderDialog("APROVAR");
        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        const enviando = screen.getByRole("button", { name: "Aprovando..." });
        expect(enviando).toBeDisabled();
        expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();

        resolver(fakeResponse("{}"));
        await waitFor(() =>
            expect(screen.getByRole("button", { name: "Aprovar" })).toBeEnabled()
        );
    });

    it("fecha ao clicar em Voltar", async () => {
        const user = userEvent.setup();
        const { onClose } = renderDialog("APROVAR");

        await user.click(screen.getByRole("button", { name: "Voltar" }));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it.each(["APROVAR", "RECUSAR"] as const)("fecha pelo botão de fechar padrão ao %s", async (acao) => {
        const user = userEvent.setup();
        const { onClose } = renderDialog(acao);

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });
});
