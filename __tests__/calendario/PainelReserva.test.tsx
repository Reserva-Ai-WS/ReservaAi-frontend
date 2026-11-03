/**
 * Testes para src/features/calendario/PainelReserva.tsx:
 * - Título e renderização de um cartão por item
 * - Repasse de salas apenas para painéis de sala
 * - gerenciarTablets habilitado só no item "Tablet"
 * - Botões de catálogo conforme gerenciarCatalogo e tipo
 */
import React from "react";
import { render, screen } from "@testing-library/react";

const mockItem = jest.fn();
const mockBotao = jest.fn();

jest.mock("@/features/calendario/ItemCard", () => ({
    ItemCard: (props: Record<string, unknown>) => {
        mockItem(props);
        return <div data-testid={`item-${props.nome as string}`} />;
    },
}));

jest.mock("@/components/BotaoPainelReserva", () => ({
    BotaoPainelReserva: (props: Record<string, unknown>) => {
        mockBotao(props);
        return <button type="button">{props.texto as string}</button>;
    },
}));

import { PainelReserva } from "@/features/calendario/PainelReserva";

const itens = [
    { id: "s1", nome: "Sala A" },
    { id: "s2", nome: "Sala B" },
];

function propsDoItem(nome: string) {
    const chamada = mockItem.mock.calls.find(([props]) => props.nome === nome);
    return chamada?.[0] as Record<string, unknown>;
}

function propsDoBotao(texto: string) {
    const chamada = mockBotao.mock.calls.find(([props]) => props.texto === texto);
    return chamada?.[0] as Record<string, unknown>;
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe("PainelReserva — Estrutura", () => {
    it("mostra o título do painel", () => {
        render(
            <PainelReserva titulo="Salas" tipo="sala" itens={itens} role="WEG" />
        );

        expect(screen.getByRole("heading", { name: "Salas" })).toBeInTheDocument();
    });

    it("renderiza um cartão por item", () => {
        render(
            <PainelReserva titulo="Salas" tipo="sala" itens={itens} role="WEG" />
        );

        expect(screen.getByTestId("item-Sala A")).toBeInTheDocument();
        expect(screen.getByTestId("item-Sala B")).toBeInTheDocument();
        expect(mockItem).toHaveBeenCalledTimes(2);
    });

    it("renderiza a lista vazia sem cartões", () => {
        render(<PainelReserva titulo="Dispositivos" tipo="dispositivo" itens={[]} role="WEG" />);

        expect(mockItem).not.toHaveBeenCalled();
    });
});

describe("PainelReserva — Props dos cartões", () => {
    it("repassa os dados do item e a lista de salas no painel de salas", () => {
        render(
            <PainelReserva titulo="Salas" tipo="sala" itens={itens} role="WEG" />
        );

        expect(propsDoItem("Sala A")).toEqual({
            id: "s1",
            nome: "Sala A",
            role: "WEG",
            tipo: "sala",
            gerenciarTablets: false,
            salas: itens,
        });
    });

    it("não repassa salas no painel de dispositivos", () => {
        render(
            <PainelReserva
                titulo="Dispositivos"
                tipo="dispositivo"
                itens={[{ id: "d1", nome: "Notebook" }]}
                role="WEG"
            />
        );

        expect(propsDoItem("Notebook").salas).toBeUndefined();
    });

    it("habilita gerenciarTablets apenas para o item Tablet", () => {
        render(
            <PainelReserva
                titulo="Dispositivos"
                tipo="dispositivo"
                itens={[
                    { id: "d1", nome: "Tablet" },
                    { id: "d2", nome: "Notebook" },
                ]}
                gerenciarTablets
                role="MANAGEMENT"
            />
        );

        expect(propsDoItem("Tablet").gerenciarTablets).toBe(true);
        expect(propsDoItem("Notebook").gerenciarTablets).toBe(false);
    });
});

describe("PainelReserva — Catálogo", () => {
    it("não mostra os botões de catálogo por padrão", () => {
        render(<PainelReserva titulo="Salas" tipo="sala" itens={itens} role="WEG" />);

        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("mostra os textos de catálogo de sala", () => {
        render(
            <PainelReserva
                titulo="Salas"
                tipo="sala"
                itens={itens}
                gerenciarCatalogo
                role="WEG"
            />
        );

        expect(screen.getByRole("button", { name: "Cadastrar nova sala" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Editar sala" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remover sala" })).toBeInTheDocument();
    });

    it("mostra os textos de catálogo de dispositivo", () => {
        render(
            <PainelReserva
                titulo="Dispositivos"
                tipo="dispositivo"
                itens={[]}
                gerenciarCatalogo
                role="WEG"
            />
        );

        expect(
            screen.getByRole("button", { name: "Cadastrar novo dispositivo" })
        ).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Editar dispositivo" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remover dispositivo" })).toBeInTheDocument();
    });

    it("passa tipo, função e perfil para os botões de catálogo", () => {
        render(
            <PainelReserva
                titulo="Salas"
                tipo="sala"
                itens={itens}
                gerenciarCatalogo
                role="WEG"
            />
        );

        expect(propsDoBotao("Cadastrar nova sala")).toEqual(
            expect.objectContaining({ tipo: "sala", funcao: "cadastrar", role: "WEG" })
        );
        expect(propsDoBotao("Editar sala")).toEqual(
            expect.objectContaining({ tipo: "sala", funcao: "editar", role: "WEG" })
        );
        expect(propsDoBotao("Remover sala")).toEqual(
            expect.objectContaining({ tipo: "sala", funcao: "remover", role: "WEG" })
        );
    });
});
