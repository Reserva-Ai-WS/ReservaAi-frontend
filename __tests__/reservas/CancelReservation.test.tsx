/**
 * Testes para CancelarReserva.tsx:
 * - Função cancelarReserva() (DELETE no BFF /api/reservas/[tipo]/[id])
 * - Componente CancelarReservaDialog (Renderização, avisos de devolução, loading, erro)
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import {
    cancelarReserva,
    CancelarReservaDialog,
} from "@/features/reservas/CancelarReserva";
import type { Reserva } from "@/features/reservas/types";

// ---------------------------------------------------------------------------
// Mocks de UI
// ---------------------------------------------------------------------------
jest.mock("sonner", () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
    DialogFooter: ({ children }: { children: React.ReactNode }) => <footer>{children}</footer>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

// Polyfill Response para jsdom
function fakeResponse(body: string, init?: { status?: number; ok?: boolean }) {
    const status = init?.status ?? 200;
    const ok = init?.ok ?? (status >= 200 && status < 300);
    return {
        ok,
        status,
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------
const mockReservaSala: Reserva = {
    id: "sala-res-1",
    tipo: "SALA",
    nome: "Auditório Principal",
    item: "Auditório Principal",
    quantidade: null,
    inicio: "2026-06-15T08:00:00-03:00",
    fim: "2026-06-15T11:30:00-03:00",
    status: "PENDENTE",
    finalidade: "Seminário de Inovação",
    motivoRecusa: null,
    solicitadaEm: "2026-06-01T10:00:00-03:00",
};

const mockReservaNotebook: Reserva = {
    id: "note-res-2",
    tipo: "NOTEBOOK",
    nome: "Notebooks Dell",
    item: "Notebooks Dell",
    quantidade: 3,
    inicio: "2026-06-15T08:00:00-03:00",
    fim: "2026-06-15T11:30:00-03:00",
    status: "PENDENTE",
    finalidade: "Treinamento Técnico",
    motivoRecusa: null,
    solicitadaEm: "2026-06-01T10:00:00-03:00",
};

const mockReservaTabletSingular: Reserva = {
    id: "tab-res-3",
    tipo: "TABLET",
    nome: "Tablet Samsung",
    item: "Tablet Samsung",
    quantidade: 1,
    inicio: "2026-06-16T09:00:00-03:00",
    fim: "2026-06-16T10:00:00-03:00",
    status: "PENDENTE",
    finalidade: "Avaliação Prática",
    motivoRecusa: null,
    solicitadaEm: "2026-06-01T10:00:00-03:00",
};

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. TESTES DA FUNÇÃO cancelarReserva()
// ===========================================================================
describe("cancelarReserva() — Chamada de API", () => {
    it("chama DELETE /api/reservas/salas/:id para reservas de sala", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        await expect(cancelarReserva({ id: "res-123", tipo: "SALA" })).resolves.toBeUndefined();
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/salas/res-123",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("chama DELETE /api/reservas/notebooks/:id para reservas de notebook", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        await cancelarReserva({ id: "res-456", tipo: "NOTEBOOK" });
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/notebooks/res-456",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("chama DELETE /api/reservas/tablets/:id para reservas de tablet", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        await cancelarReserva({ id: "res-789", tipo: "TABLET" });
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/tablets/res-789",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("chama DELETE /api/reservas/headphones/:id para fones de ouvido", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        await cancelarReserva({ id: "res-999", tipo: "HEADPHONE" });
        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/headphones/res-999",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("lança erro com o campo 'detail' retornado pela API", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(JSON.stringify({ detail: "A reserva já está em andamento." }), { status: 409, ok: false })
        );

        await expect(cancelarReserva({ id: "res-1", tipo: "SALA" })).rejects.toThrow(
            "A reserva já está em andamento."
        );
    });

    it("usa fallback de status 403 quando não há detail", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 403, ok: false }));

        await expect(cancelarReserva({ id: "res-1", tipo: "SALA" })).rejects.toThrow(
            "Você só pode cancelar reservas criadas por você."
        );
    });

    it("usa fallback de status 404 quando não há detail", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 404, ok: false }));

        await expect(cancelarReserva({ id: "res-1", tipo: "SALA" })).rejects.toThrow(
            "Esta reserva não existe mais."
        );
    });

    it("usa fallback de status 409 quando não há detail", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 409, ok: false }));

        await expect(cancelarReserva({ id: "res-1", tipo: "SALA" })).rejects.toThrow(
            "Esta reserva não pode mais ser cancelada."
        );
    });

    it("usa fallback de status 401 quando não há detail", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 401, ok: false }));

        await expect(cancelarReserva({ id: "res-1", tipo: "SALA" })).rejects.toThrow(
            "Sua sessão expirou. Entre novamente para continuar."
        );
    });
});

// ===========================================================================
// 2. TESTES DO COMPONENTE CancelarReservaDialog
// ===========================================================================
describe("CancelarReservaDialog — Renderização e Interações", () => {
    it("não renderiza quando reserva=null", () => {
        render(
            <CancelarReservaDialog
                reserva={null}
                onClose={jest.fn()}
                onCancelada={jest.fn()}
            />
        );
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza detalhes da reserva de SALA (horário e aviso de liberação)", () => {
        render(
            <CancelarReservaDialog
                reserva={mockReservaSala}
                onClose={jest.fn()}
                onCancelada={jest.fn()}
            />
        );

        expect(screen.getByRole("heading", { name: "Cancelar reserva" })).toBeInTheDocument();
        expect(screen.getByText("Auditório Principal")).toBeInTheDocument();
        expect(screen.getByText("15/06/2026 08:00 até 15/06/2026 11:30")).toBeInTheDocument();
        expect(screen.getByText("Seminário de Inovação")).toBeInTheDocument();
        expect(
            screen.getByText("Ao cancelar, a sala voltará a ficar disponível para o período.")
        ).toBeInTheDocument();
    });

    it("renderiza detalhes de reserva de EQUIPAMENTO (quantidade no plural e aviso de estoque)", () => {
        render(
            <CancelarReservaDialog
                reserva={mockReservaNotebook}
                onClose={jest.fn()}
                onCancelada={jest.fn()}
            />
        );

        expect(screen.getByText("Notebooks Dell")).toBeInTheDocument();
        expect(
            screen.getByText("15/06/2026 08:00 até 15/06/2026 11:30 . 3 unidades")
        ).toBeInTheDocument();
        expect(
            screen.getByText("Ao cancelar, a quantidade será devolvida ao estoque disponível.")
        ).toBeInTheDocument();
    });

    it("renderiza '1 unidade' no singular quando quantity=1", () => {
        render(
            <CancelarReservaDialog
                reserva={mockReservaTabletSingular}
                onClose={jest.fn()}
                onCancelada={jest.fn()}
            />
        );

        expect(
            screen.getByText("16/06/2026 09:00 até 16/06/2026 10:00 . 1 unidade")
        ).toBeInTheDocument();
    });

    it("chama onClose ao clicar no botão 'Voltar'", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();

        render(
            <CancelarReservaDialog
                reserva={mockReservaSala}
                onClose={onClose}
                onCancelada={jest.fn()}
            />
        );

        await user.click(screen.getByRole("button", { name: "Voltar" }));
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("chama onClose ao clicar no botão 'Fechar formulário'", async () => {
        const user = userEvent.setup();
        const onClose = jest.fn();

        render(
            <CancelarReservaDialog
                reserva={mockReservaSala}
                onClose={onClose}
                onCancelada={jest.fn()}
            />
        );

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("cancela a reserva e chama onCancelada em caso de sucesso", async () => {
        const user = userEvent.setup();
        const onCancelada = jest.fn();

        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        render(
            <CancelarReservaDialog
                reserva={mockReservaSala}
                onClose={jest.fn()}
                onCancelada={onCancelada}
            />
        );

        await user.click(screen.getByRole("button", { name: "Cancelar reserva" }));

        expect(mockFetch).toHaveBeenCalledWith(
            "/api/reservas/salas/sala-res-1",
            expect.objectContaining({ method: "DELETE" })
        );
        expect(toast.success).toHaveBeenCalledWith("Reserva cancelada.");
        expect(onCancelada).toHaveBeenCalledTimes(1);
    });

    it("exibe estado de carregamento enquanto a requisição está em andamento", async () => {
        const user = userEvent.setup();

        // Promise suspensa para validar o estado durante o carregamento
        mockFetch.mockReturnValue(new Promise(() => {}));

        render(
            <CancelarReservaDialog
                reserva={mockReservaSala}
                onClose={jest.fn()}
                onCancelada={jest.fn()}
            />
        );

        await user.click(screen.getByRole("button", { name: "Cancelar reserva" }));

        const botaoConfirmar = screen.getByRole("button", { name: /cancelando\.\.\./i });
        expect(botaoConfirmar).toBeInTheDocument();
        expect(botaoConfirmar).toBeDisabled();
        expect(botaoConfirmar).toHaveAttribute("aria-busy", "true");

        expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();

        // O X também fica bloqueado durante o salvamento
        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));
        expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("exibe a mensagem de erro retornada pela API", async () => {
        const user = userEvent.setup();

        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ detail: "Esta reserva não pode mais ser cancelada." }),
                { status: 409, ok: false }
            )
        );

        render(
            <CancelarReservaDialog
                reserva={mockReservaSala}
                onClose={jest.fn()}
                onCancelada={jest.fn()}
            />
        );

        await user.click(screen.getByRole("button", { name: "Cancelar reserva" }));

        const alerta = await screen.findByRole("alert");
        expect(alerta).toHaveTextContent("Esta reserva não pode mais ser cancelada.");
    });
});
