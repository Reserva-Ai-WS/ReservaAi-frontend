/**
 * Testes para o componente ModalRecusarReserva.tsx:
 * - Abertura e renderização do formulário
 * - Validação de motivo obrigatório
 * - Fechamento pelo botão Cancelar e pelo botão de fechar (X)
 * - Submissão com sucesso enviando rejectionReason (PATCH /api/reservas/salas/[id]/aprovacao)
 * - Tratamento de erros RFC 7807 e exceções
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalRecusarReserva } from "@/features/reservas/ModalRecusarReserva";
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

describe("ModalRecusarReserva", () => {
    const onCloseMock = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        global.fetch = jest.fn();
    });

    it("não renderiza o diálogo quando reservationId é null", () => {
        render(<ModalRecusarReserva reservationId={null} stage="WEG" onClose={onCloseMock} />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza o cabeçalho e campo de descrição da recusa", () => {
        render(<ModalRecusarReserva reservationId="sala-1" stage="WEG" onClose={onCloseMock} />);

        expect(screen.getByRole("heading", { name: "Recusar reserva" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Salas")).toBeInTheDocument();
        expect(screen.getByLabelText("Descrição da recusa")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Recusar" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    });

    it("exibe erro de validação ao tentar submeter sem motivo", async () => {
        const user = userEvent.setup();
        render(<ModalRecusarReserva reservationId="sala-1" stage="WEG" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Recusar" }));

        expect(screen.getByText("Informe o motivo da recusa.")).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("submete com sucesso enviando rejectionReason corretamente", async () => {
        const user = userEvent.setup();
        (global.fetch as jest.Mock).mockResolvedValueOnce(fakeResponse("", { status: 204 }));

        render(<ModalRecusarReserva reservationId="sala-123" stage="WEG" onClose={onCloseMock} />);

        await user.type(screen.getByLabelText("Descrição da recusa"), "Manutenção preventiva");
        await user.click(screen.getByRole("button", { name: "Recusar" }));

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                "/api/reservas/salas/sala-123/aprovacao",
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: expect.stringContaining('"rejectionReason":"Manutenção preventiva"'),
                }
            );
        });

        expect(toast.success).toHaveBeenCalledWith("Reserva recusada. O usuário será notificado.");
        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("chama onClose ao clicar no botão Cancelar", async () => {
        const user = userEvent.setup();
        render(<ModalRecusarReserva reservationId="sala-1" stage="WEG" onClose={onCloseMock} />);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("exibe mensagem de erro quando a API falha", async () => {
        const user = userEvent.setup();
        const problemJson = JSON.stringify({
            title: "Erro de negócio",
            detail: "Reserva não pode ser recusada.",
        });
        (global.fetch as jest.Mock).mockResolvedValueOnce(fakeResponse(problemJson, { status: 400 }));

        render(<ModalRecusarReserva reservationId="sala-1" stage="WEG" onClose={onCloseMock} />);

        await user.type(screen.getByLabelText("Descrição da recusa"), "Conflito");
        await user.click(screen.getByRole("button", { name: "Recusar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Reserva não pode ser recusada.");
        expect(onCloseMock).not.toHaveBeenCalled();
    });
});
