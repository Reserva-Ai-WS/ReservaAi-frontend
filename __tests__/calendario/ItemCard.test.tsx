/**
 * Testes para src/features/calendario/ItemCard.tsx:
 * - Nome do item e botão de nova reserva com os dados corretos
 * - Botões de gerenciamento de tablets só quando solicitado
 * - Repasse de salas e do id para o botão de reserva
 */
import React from "react";
import { render, screen } from "@testing-library/react";

const mockBotao = jest.fn();

jest.mock("@/components/BotaoPainelReserva", () => ({
    BotaoPainelReserva: (props: Record<string, unknown>) => {
        mockBotao(props);
        return <button type="button">{props.texto as string}</button>;
    },
}));

import { ItemCard } from "@/features/calendario/ItemCard";
import type { SalaOpcao } from "@/features/reservas/novaReserva";

const salas: SalaOpcao[] = [
    { id: "s1", nome: "Sala A" },
    { id: "s2", nome: "Sala B" },
];

function propsDoBotao(texto: string) {
    const chamada = mockBotao.mock.calls.find(([props]) => props.texto === texto);
    return chamada?.[0] as Record<string, unknown>;
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe("ItemCard — Estrutura", () => {
    it("mostra o nome do item", () => {
        render(<ItemCard nome="Sala de Reunião A" role="WEG" tipo="sala" />);

        expect(screen.getByText("Sala de Reunião A")).toBeInTheDocument();
    });

    it("mostra apenas o botão de nova reserva por padrão", () => {
        render(<ItemCard nome="Sala de Reunião A" role="WEG" tipo="sala" />);

        expect(screen.getAllByRole("button")).toHaveLength(1);
        expect(screen.getByRole("button", { name: "Nova Reserva" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Editar tablets" })).not.toBeInTheDocument();
    });

    it("mostra os botões de tablets quando gerenciarTablets é true", () => {
        render(
            <ItemCard
                nome="Tablet"
                role="MANAGEMENT"
                tipo="dispositivo"
                gerenciarTablets
            />
        );

        expect(screen.getByRole("button", { name: "Nova Reserva" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cadastrar tablets" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Editar tablets" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remover tablets" })).toBeInTheDocument();
    });
});

describe("ItemCard — Props dos botões", () => {
    it("passa os dados do item para a nova reserva", () => {
        render(
            <ItemCard
                id="item-1"
                nome="Sala de Reunião A"
                role="WEG"
                tipo="sala"
                salas={salas}
            />
        );

        expect(propsDoBotao("Nova Reserva")).toEqual(
            expect.objectContaining({
                texto: "Nova Reserva",
                tipo: "sala",
                funcao: "reservar",
                role: "WEG",
                itemId: "item-1",
                itemNome: "Sala de Reunião A",
                salas,
            })
        );
    });

    it("passa a função e o tipo corretos nos botões de tablet", () => {
        render(
            <ItemCard nome="Tablet" role="MANAGEMENT" tipo="dispositivo" gerenciarTablets />
        );

        expect(propsDoBotao("Cadastrar tablets")).toEqual(
            expect.objectContaining({ funcao: "cadastrar", tipo: "dispositivo", role: "MANAGEMENT" })
        );
        expect(propsDoBotao("Editar tablets")).toEqual(
            expect.objectContaining({ funcao: "editar" })
        );
        expect(propsDoBotao("Remover tablets")).toEqual(
            expect.objectContaining({ funcao: "remover" })
        );
    });
});
