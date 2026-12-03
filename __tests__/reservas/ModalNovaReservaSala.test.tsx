/**
 * Testes para o componente ModalNovaReservaSala.tsx:
 * - Abertura e renderização do formulário
 * - Validações de campos obrigatórios, datas e horários
 * - Verificação de disponibilidade de salas
 * - Submissão com sucesso (POST /api/reservas/salas, toast, refresh, onOpenChange)
 * - Tratamento de erros RFC 7807 e sala indisponível
 */
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalNovaReservaSala } from "@/features/reservas/ModalNovaReservaSala";
import { consultarSalasDisponiveis } from "@/features/reservas/disponibilidade";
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

jest.mock("@/features/reservas/disponibilidade", () => ({
    consultarSalasDisponiveis: jest.fn(),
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

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const mockConsultarSalas = consultarSalasDisponiveis as jest.Mock;

const mockSalas = [
    { id: "101", nome: "Sala de Reunião A" },
    { id: "102", nome: "Sala de Treinamento B" },
    { id: "103", nome: "Auditório" },
];

// Gera dia de semana futuro garantido
function getDataFuturaDiaUtil() {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    while (d.getDay() === 0 || d.getDay() === 6) {
        d.setDate(d.getDate() + 1);
    }
    return d.toISOString().slice(0, 10);
}

beforeEach(() => {
    jest.clearAllMocks();
    capturedOnOpenChange = undefined;
    mockConsultarSalas.mockResolvedValue(mockSalas);
});

// ===========================================================================
// 1. ABERTURA E RENDERIZAÇÃO
// ===========================================================================
describe("ModalNovaReservaSala — Abertura e Renderização", () => {
    it("não renderiza quando open=false", () => {
        render(<ModalNovaReservaSala open={false} onOpenChange={jest.fn()} salas={mockSalas} />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza título, campos e opções de salas quando open=true", () => {
        render(<ModalNovaReservaSala open={true} onOpenChange={jest.fn()} salas={mockSalas} />);

        expect(screen.getByRole("heading", { name: "Nova Reserva de Sala" })).toBeInTheDocument();
        expect(screen.getByLabelText(/sala/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/data/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/horário - início/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/horário - fim/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/finalidade/i)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /solicitar reserva/i })).toBeInTheDocument();
    });

    it("pré-seleciona a sala quando salaInicialId é informado", () => {
        render(
            <ModalNovaReservaSala
                open={true}
                onOpenChange={jest.fn()}
                salas={mockSalas}
                salaInicialId="102"
            />
        );

        expect(screen.getByLabelText(/sala/i)).toHaveValue("102");
    });

    it("chama onOpenChange(false) ao clicar no botão 'Cancelar'", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(<ModalNovaReservaSala open={true} onOpenChange={onOpenChange} salas={mockSalas} />);
        await user.click(screen.getByRole("button", { name: /cancelar/i }));

        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(mockFetch).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 2. VALIDAÇÃO CLIENT-SIDE
// ===========================================================================
describe("ModalNovaReservaSala — Validações Client-side", () => {
    it("exibe mensagens de validação ao submeter formulário com sala selecionada mas campos restantes vazios", async () => {
        const user = userEvent.setup();
        render(<ModalNovaReservaSala open={true} onOpenChange={jest.fn()} salas={mockSalas} />);

        // Seleciona a sala para habilitar o botão
        await user.selectOptions(screen.getByLabelText(/sala/i), "101");
        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        expect(await screen.findByText("Informe a data.")).toBeInTheDocument();
        expect(screen.getByText("Informe o horário de início.")).toBeInTheDocument();
        expect(screen.getByText("Informe o horário de término.")).toBeInTheDocument();
        expect(screen.getByText("Informe a finalidade da reserva.")).toBeInTheDocument();
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("bloqueia horários fora do expediente", async () => {
        const user = userEvent.setup();
        render(<ModalNovaReservaSala open={true} onOpenChange={jest.fn()} salas={mockSalas} />);

        await user.selectOptions(screen.getByLabelText(/sala/i), "101");
        await user.type(screen.getByLabelText(/horário - início/i), "06:00");
        await user.type(screen.getByLabelText(/horário - fim/i), "07:00");
        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        const errosExpediente = await screen.findAllByText(/entre 07:30 e 21:45/i);
        expect(errosExpediente.length).toBeGreaterThanOrEqual(1);
        expect(mockFetch).not.toHaveBeenCalled();
    });
});

// ===========================================================================
// 3. SUBMISSÃO COM SUCESSO E ERROS
// ===========================================================================
describe("ModalNovaReservaSala — Submissão e Resposta da API", () => {
    it("envia reserva com sucesso, exibe toast, atualiza router e fecha o modal", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 201 }));

        render(<ModalNovaReservaSala open={true} onOpenChange={onOpenChange} salas={mockSalas} />);

        const dataValida = getDataFuturaDiaUtil();

        await user.selectOptions(screen.getByLabelText(/sala/i), "101");
        await user.type(screen.getByLabelText(/data/i), dataValida);
        await user.type(screen.getByLabelText(/horário - início/i), "08:30");
        await user.type(screen.getByLabelText(/horário - fim/i), "10:30");
        await user.type(screen.getByLabelText(/finalidade/i), "Reunião de Equipe");

        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledWith(
                "/api/reservas/salas",
                expect.objectContaining({
                    method: "POST",
                    body: expect.stringContaining("Reunião de Equipe"),
                })
            );
            expect(toast.success).toHaveBeenCalledWith(
                "Reserva solicitada! Ela ficará pendente até ser aprovada."
            );
            expect(mockRefresh).toHaveBeenCalled();
            expect(onOpenChange).toHaveBeenCalledWith(false);
        });
    });

    it("avisa quando a sala escolhida não estiver disponível no período", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        // No momento em que o período é digitado, apenas outras salas aparecem disponíveis
        mockConsultarSalas.mockResolvedValue([
            { id: "102", nome: "Sala de Treinamento B" },
            { id: "103", nome: "Auditório" },
        ]);

        render(<ModalNovaReservaSala open={true} onOpenChange={onOpenChange} salas={mockSalas} />);

        const dataValida = getDataFuturaDiaUtil();

        await user.selectOptions(screen.getByLabelText(/sala/i), "101");
        await user.type(screen.getByLabelText(/data/i), dataValida);
        await user.type(screen.getByLabelText(/horário - início/i), "09:00");
        await user.type(screen.getByLabelText(/horário - fim/i), "11:00");

        // O componente detecta que a sala 101 não está na lista de disponíveis
        expect(
            await screen.findByText("A sala escolhida não está disponível nesse período.")
        ).toBeInTheDocument();

        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("exibe erros específicos de campos retornados pela API (RFC 7807)", async () => {
        const user = userEvent.setup();

        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({
                    title: "Erro de validação",
                    status: 400,
                    errors: [{ field: "purpose", message: "Finalidade muito curta." }],
                }),
                { status: 400 }
            )
        );

        render(<ModalNovaReservaSala open={true} onOpenChange={jest.fn()} salas={mockSalas} />);

        const dataValida = getDataFuturaDiaUtil();

        await user.selectOptions(screen.getByLabelText(/sala/i), "101");
        await user.type(screen.getByLabelText(/data/i), dataValida);
        await user.type(screen.getByLabelText(/horário - início/i), "14:00");
        await user.type(screen.getByLabelText(/horário - fim/i), "16:00");
        await user.type(screen.getByLabelText(/finalidade/i), "ABC");

        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        expect(await screen.findByText("Finalidade muito curta.")).toBeInTheDocument();
    });
});
