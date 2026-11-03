/**
 * Testes para src/features/reservas/ReservaDialogs.tsx (DetalhesDialog):
 * - Não renderiza sem reserva
 * - Cabeçalho e descrição por tipo (sala x dispositivo)
 * - Campos: tipo, quantidade (só dispositivo), solicitada em, período e finalidade
 * - Bloco de motivo apenas para reservas recusadas
 * - Botões de fechar acionam onClose
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}));

import { DetalhesDialog } from "@/features/reservas/ReservaDialogs";
import type { Reserva } from "@/features/reservas/types";

function reserva(over: Partial<Reserva> = {}): Reserva {
    return {
        id: "res-1",
        tipo: "SALA",
        nome: "Sala de Reunião A",
        item: "Sala de Reunião A",
        quantidade: null,
        inicio: "2026-06-15T11:00:00.000Z",
        fim: "2026-06-15T13:00:00.000Z",
        status: "PENDENTE",
        finalidade: "Treinamento",
        motivoRecusa: null,
        solicitadaEm: "2026-06-10T12:00:00.000Z",
        ...over,
    };
}

function renderizar(r: Reserva | null, onClose = jest.fn()) {
    render(<DetalhesDialog reserva={r} onClose={onClose} />);
    return onClose;
}

describe("DetalhesDialog — Estrutura", () => {
    it("não renderiza quando reserva é null", () => {
        renderizar(null);

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("mostra o título e a descrição de sala", () => {
        renderizar(reserva());

        expect(
            screen.getByRole("heading", { name: "Detalhes da reserva" })
        ).toBeInTheDocument();
        expect(screen.getByText("Reserva de sala")).toBeInTheDocument();
        expect(screen.getByText("Sala de Reunião A")).toBeInTheDocument();
        expect(screen.getByText("Pendente")).toBeInTheDocument();
    });

    it("mostra a descrição de dispositivo", () => {
        renderizar(reserva({ tipo: "NOTEBOOK", nome: "Notebook Dell", item: "Notebook Dell" }));

        expect(screen.getByText("Reserva de dispositivo")).toBeInTheDocument();
    });
});

describe("DetalhesDialog — Campos", () => {
    it("mostra os dados de uma reserva de sala sem quantidade", () => {
        renderizar(reserva());

        expect(screen.getByText("Tipo")).toBeInTheDocument();
        expect(screen.getByText("Sala")).toBeInTheDocument();
        expect(screen.queryByText("Quantidade")).not.toBeInTheDocument();
        expect(screen.getByText("10/06/2026 09:00")).toBeInTheDocument();
        expect(
            screen.getByText("15/06/2026 08:00 até 15/06/2026 10:00")
        ).toBeInTheDocument();
        expect(screen.getByText("Treinamento")).toBeInTheDocument();
    });

    it("mostra quantidade no plural para dispositivos", () => {
        renderizar(reserva({ tipo: "TABLET", quantidade: 3 }));

        expect(screen.getByText("Quantidade")).toBeInTheDocument();
        expect(screen.getByText("3 unidades")).toBeInTheDocument();
        expect(screen.getByText("Dispositivo")).toBeInTheDocument();
    });

    it("usa o singular quando a quantidade é 1", () => {
        renderizar(reserva({ tipo: "TABLET", quantidade: 1 }));

        expect(screen.getByText("1 unidade")).toBeInTheDocument();
    });

    it("mostra 'Não informada' quando a finalidade está vazia", () => {
        renderizar(reserva({ finalidade: null }));

        expect(screen.getByText("Não informada")).toBeInTheDocument();
    });
});

describe("DetalhesDialog — Motivo da recusa", () => {
    it("mostra o motivo quando a reserva foi recusada", () => {
        renderizar(reserva({ status: "RECUSADA", motivoRecusa: "Sala em manutenção." }));

        expect(screen.getByText(/Motivo da recusa:/).closest("p")).toHaveTextContent(
            "Sala em manutenção."
        );
    });

    it("usa 'Não informado' quando a recusa não tem motivo", () => {
        renderizar(reserva({ status: "RECUSADA", motivoRecusa: null }));

        expect(screen.getByText(/Motivo da recusa:/).closest("p")).toHaveTextContent(
            "Não informado"
        );
    });

    it.each(["PENDENTE", "APROVADA", "CANCELADA"] as const)(
        "não mostra o bloco de motivo para status %s",
        (status) => {
            renderizar(reserva({ status }));

            expect(screen.queryByText(/Motivo da recusa:/)).not.toBeInTheDocument();
        }
    );
});

describe("DetalhesDialog — Fechamento", () => {
    it("fecha pelo botão Fechar", async () => {
        const user = userEvent.setup();
        const onClose = renderizar(reserva());

        await user.click(screen.getByRole("button", { name: "Fechar" }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("fecha pelo ícone de fechar", async () => {
        const user = userEvent.setup();
        const onClose = renderizar(reserva());

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
