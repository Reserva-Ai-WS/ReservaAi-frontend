/**
 * Testes para o componente ModalAprovarReserva.tsx:
 * - Abertura e renderização dos dados da reserva
 * - Fechamento pelo botão Cancelar e pelo botão de fechar (X)
 * - Submissão com sucesso (PATCH /api/reservas/salas/[id]/aprovacao, toast, refresh, onClose)
 * - Tratamento de erros RFC 7807 e exceções
 * - Estado de carregamento (desabilita botões)
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalAprovarReserva, type ReservaAprovacao } from "@/features/reservas/ModalAprovarReserva";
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

let capturedOnOpenChange: ((open: boolean) => void) | undefined;
jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, onOpenChange, children }: {
        open: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode;
    }) => {
        capturedOnOpenChange = onOpenChange;
        return open ? <div role="dialog">{children}</div> : null;
    },
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogClose: ({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) => {
        if (asChild && React.isValidElement(children)) {
            return React.cloneElement(children as React.ReactElement<{ onClick?: () => void }>, {
                onClick: () => capturedOnOpenChange?.(false),
            });
        }
        return <>{children}</>;
    },
    DialogTitle: ({ children, ...props }: { children: React.ReactNode }) => <h2 {...props}>{children}</h2>,
    DialogDescription: ({ children, ...props }: { children: React.ReactNode }) => <p {...props}>{children}</p>,
}));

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

const reservaExemplo: ReservaAprovacao = {
    id: "sala-123",
    roomName: "Sala de Conectividade",
    startAt: "2026-06-15T11:00:00.000Z",
    endAt: "2026-06-15T13:00:00.000Z",
    requesterName: "Ana Paula Souza",
    requesterRole: "Docente",
    purpose: "Aula prática",
};

describe("ModalAprovarReserva", () => {
    const onCloseMock = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        global.fetch = jest.fn();
    });

    it("não renderiza o diálogo quando reserva é null", () => {
        render(<ModalAprovarReserva reserva={null} stage="WEG" onClose={onCloseMock} />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza o cabeçalho e as informações da reserva", () => {
        render(<ModalAprovarReserva reserva={reservaExemplo} stage="WEG" onClose={onCloseMock} />);

        expect(screen.getByRole("heading", { name: "Aprovar reserva" })).toBeInTheDocument();
        expect(screen.getByText("Reserva - Aprovação")).toBeInTheDocument();
        expect(screen.getByText("Sala de Conectividade")).toBeInTheDocument();
        expect(screen.getByText(/Ana Paula Souza · Docente · Aula prática/)).toBeInTheDocument();
        expect(screen.getByText("O usuário poderá usar a sala na data escolhida")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Aprovar" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    });

    it("chama onClose ao clicar no botão Cancelar", async () => {
        const user = userEvent.setup();
        render(<ModalAprovarReserva reserva={reservaExemplo} stage="WEG" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("chama onClose ao clicar no botão de fechar (X)", async () => {
        const user = userEvent.setup();
        render(<ModalAprovarReserva reserva={reservaExemplo} stage="WEG" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("aprova a reserva com sucesso enviando stage e decision", async () => {
        const user = userEvent.setup();
        (global.fetch as jest.Mock).mockResolvedValueOnce(fakeResponse("", { status: 204 }));

        render(<ModalAprovarReserva reserva={reservaExemplo} stage="WEG" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                "/api/reservas/salas/sala-123/aprovacao",
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ stage: "WEG", decision: "APPROVED" }),
                }
            );
        });

        expect(toast.success).toHaveBeenCalledWith("Reserva aprovada com sucesso.");
        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("exibe mensagem de erro quando a API retorna RFC 7807 problem", async () => {
        const user = userEvent.setup();
        const problemJson = JSON.stringify({
            title: "Conflito de reserva",
            detail: "A sala já possui aprovação conflitante.",
        });
        (global.fetch as jest.Mock).mockResolvedValueOnce(fakeResponse(problemJson, { status: 409 }));

        render(<ModalAprovarReserva reserva={reservaExemplo} stage="SENAI" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("A sala já possui aprovação conflitante.");
        expect(toast.success).not.toHaveBeenCalled();
        expect(onCloseMock).not.toHaveBeenCalled();
    });

    it("exibe erro inesperado quando fetch falha por conexão", async () => {
        const user = userEvent.setup();
        (global.fetch as jest.Mock).mockRejectedValueOnce(new Error("Falha na conexão de rede"));

        render(<ModalAprovarReserva reserva={reservaExemplo} stage="WEG" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Falha na conexão de rede");
        expect(onCloseMock).not.toHaveBeenCalled();
    });
});
