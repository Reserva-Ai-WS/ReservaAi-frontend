/**
 * Testes para o componente ModalNovaReservaDispositivo.tsx:
 * - Abertura e pré-seleção com tipoInicial
 * - Controles de quantidade (+ e -)
 * - Verificação de estoque disponível via consultarDispositivosDisponiveis()
 * - Validações de campos obrigatórios e horários
 * - Submissão e criação com sucesso (POST /api/reservas/dispositivos)
 * - Tratamento de erros de indisponibilidade e RFC 7807
 */
import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalNovaReservaDispositivo } from "@/features/reservas/ModalNovaReservaDispositivo";
import { consultarDispositivosDisponiveis } from "@/features/reservas/disponibilidade";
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
    consultarDispositivosDisponiveis: jest.fn(),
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

const mockConsultarDispositivos = consultarDispositivosDisponiveis as jest.Mock;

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
    mockConsultarDispositivos.mockResolvedValue(10);
});

// ===========================================================================
// 1. ABERTURA E RENDERIZAÇÃO
// ===========================================================================
describe("ModalNovaReservaDispositivo — Abertura e Renderização", () => {
    it("não renderiza quando open=false", () => {
        render(<ModalNovaReservaDispositivo open={false} onOpenChange={jest.fn()} />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza título, seletor de equipamento e campos do formulário", () => {
        const { container } = render(<ModalNovaReservaDispositivo open={true} onOpenChange={jest.fn()} />);

        expect(screen.getByRole("heading", { name: "Nova Reserva de Dispositivo" })).toBeInTheDocument();
        expect(screen.getByLabelText(/dispositivo/i)).toBeInTheDocument();

        const inputQuantidade = container.querySelector("input#quantidade");
        expect(inputQuantidade).toHaveValue("1");

        expect(screen.getByLabelText(/^data$/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/finalidade/i)).toBeInTheDocument();
    });

    it("pré-seleciona a categoria quando tipoInicial for fornecido", async () => {
        render(
            <ModalNovaReservaDispositivo
                open={true}
                onOpenChange={jest.fn()}
                tipoInicial="NOTEBOOK"
            />
        );

        expect(screen.getByLabelText(/dispositivo/i)).toHaveValue("NOTEBOOK");

        // Aguarda a consulta de disponibilidade do useEffect para não atualizar fora do act()
        expect(
            await screen.findByText("Tem 10 unidades disponíveis para reserva")
        ).toBeInTheDocument();
    });
});

// ===========================================================================
// 2. CONTROLES DE QUANTIDADE E ESTOQUE
// ===========================================================================
describe("ModalNovaReservaDispositivo — Controles de Quantidade", () => {
    it("aumenta e diminui a quantidade ao clicar nos botões + e -", async () => {
        const user = userEvent.setup();
        const { container } = render(
            <ModalNovaReservaDispositivo open={true} onOpenChange={jest.fn()} tipoInicial="TABLET" />
        );

        const botaoDiminuir = screen.getByRole("button", { name: /diminuir quantidade/i });
        const botaoAumentar = screen.getByRole("button", { name: /aumentar quantidade/i });
        const inputQuantidade = container.querySelector("input#quantidade");

        // Inicialmente 1, botão diminuir deve estar desabilitado
        expect(inputQuantidade).toHaveValue("1");
        expect(botaoDiminuir).toBeDisabled();

        // Clica em aumentar (+)
        await user.click(botaoAumentar);
        expect(inputQuantidade).toHaveValue("2");
        expect(botaoDiminuir).toBeEnabled();

        // Clica em diminuir (-)
        await user.click(botaoDiminuir);
        expect(inputQuantidade).toHaveValue("1");
    });

    it("exibe aviso quando nenhuma unidade estiver disponível no período", async () => {
        mockConsultarDispositivos.mockResolvedValue(0);

        render(<ModalNovaReservaDispositivo open={true} onOpenChange={jest.fn()} tipoInicial="TABLET" />);

        const dataValida = getDataFuturaDiaUtil();
        fireEvent.change(screen.getByLabelText(/^data$/i), { target: { value: dataValida } });

        expect(
            await screen.findByText(/não há tablets disponíveis/i)
        ).toBeInTheDocument();
    });
});

// ===========================================================================
// 3. SUBMISSÃO COM SUCESSO E ERROS
// ===========================================================================
describe("ModalNovaReservaDispositivo — Submissão e API", () => {
    it("envia reserva com sucesso, exibe toast, atualiza router e fecha o modal", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 201 }));

        render(
            <ModalNovaReservaDispositivo
                open={true}
                onOpenChange={onOpenChange}
                tipoInicial="NOTEBOOK"
            />
        );

        const dataValida = getDataFuturaDiaUtil();

        fireEvent.change(screen.getByLabelText(/^data$/i), { target: { value: dataValida } });
        fireEvent.change(screen.getByLabelText(/horário - início/i), { target: { value: "08:00" } });
        fireEvent.change(screen.getByLabelText(/horário - fim/i), { target: { value: "09:00" } });
        await user.type(screen.getByLabelText(/finalidade/i), "Treinamento WEG");

        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledWith(
                "/api/reservas/dispositivos",
                expect.objectContaining({
                    method: "POST",
                    body: expect.stringContaining("Treinamento WEG"),
                })
            );
            expect(toast.success).toHaveBeenCalledWith(
                "Reserva solicitada! Ela ficará pendente até ser aprovada."
            );
            expect(mockRefresh).toHaveBeenCalled();
            expect(onOpenChange).toHaveBeenCalledWith(false);
        });
    });

    it("exibe erro se o estoque esgotar no momento do envio", async () => {
        const user = userEvent.setup();
        const onOpenChange = jest.fn();

        render(
            <ModalNovaReservaDispositivo
                open={true}
                onOpenChange={onOpenChange}
                tipoInicial="NOTEBOOK"
            />
        );

        const dataValida = getDataFuturaDiaUtil();

        fireEvent.change(screen.getByLabelText(/^data$/i), { target: { value: dataValida } });
        fireEvent.change(screen.getByLabelText(/horário - início/i), { target: { value: "08:00" } });
        fireEvent.change(screen.getByLabelText(/horário - fim/i), { target: { value: "09:00" } });
        await user.type(screen.getByLabelText(/finalidade/i), "Apresentação");

        // No momento da submissão a API de disponibilidade retorna 0 unidades livres
        mockConsultarDispositivos.mockResolvedValue(0);

        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        expect(
            await screen.findByText("Não há unidades disponíveis para este período.")
        ).toBeInTheDocument();

        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("exibe erro retornado pela API via RFC 7807", async () => {
        const user = userEvent.setup();

        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({
                    title: "Erro de negócio",
                    status: 400,
                    errors: [{ field: "purpose", message: "Finalidade deve conter pelo menos 10 caracteres." }],
                }),
                { status: 400 }
            )
        );

        render(
            <ModalNovaReservaDispositivo
                open={true}
                onOpenChange={jest.fn()}
                tipoInicial="HEADPHONE"
            />
        );

        const dataValida = getDataFuturaDiaUtil();

        fireEvent.change(screen.getByLabelText(/^data$/i), { target: { value: dataValida } });
        fireEvent.change(screen.getByLabelText(/horário - início/i), { target: { value: "08:00" } });
        fireEvent.change(screen.getByLabelText(/horário - fim/i), { target: { value: "09:00" } });
        await user.type(screen.getByLabelText(/finalidade/i), "Curto");

        await user.click(screen.getByRole("button", { name: /solicitar reserva/i }));

        expect(
            await screen.findByText("Finalidade deve conter pelo menos 10 caracteres.")
        ).toBeInTheDocument();
    });
});
