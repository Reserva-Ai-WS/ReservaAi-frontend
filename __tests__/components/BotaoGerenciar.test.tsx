/**
 * Testes para src/components/BotaoGerenciar.tsx:
 * - Três botões (cadastrar, editar, remover) com os textos recebidos
 * - Repassa tipo, role e função para o BotaoPainelReserva
 * - Tema escuro troca as classes
 */
import React from "react";
import { render, screen } from "@testing-library/react";

const mockBotao = jest.fn();

jest.mock("@/components/BotaoPainelReserva", () => ({
    BotaoPainelReserva: (props: Record<string, unknown>) => {
        mockBotao(props);
        return <button type="button" className={props.className as string}>{props.texto as string}</button>;
    },
}));

import { BotaoGerenciar, TEMAS_GERENCIAR } from "@/components/BotaoGerenciar";

const TEXTOS = { cadastrar: "Cadastrar nova sala", editar: "Editar sala", remover: "Remover sala" };

beforeEach(() => mockBotao.mockClear());

describe("BotaoGerenciar", () => {
    it("renderiza os três botões com os textos", () => {
        render(<BotaoGerenciar tipo="sala" role="WEG" textos={TEXTOS} />);

        expect(screen.getByRole("button", { name: "Cadastrar nova sala" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Editar sala" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remover sala" })).toBeInTheDocument();
    });

    it("repassa tipo, role e função para cada botão", () => {
        render(<BotaoGerenciar tipo="dispositivo" role="SENAI" textos={TEXTOS} />);

        const funcoes = mockBotao.mock.calls.map(([p]) => [p.funcao, p.tipo, p.role]);
        expect(funcoes).toEqual([
            ["cadastrar", "dispositivo", "SENAI"],
            ["editar", "dispositivo", "SENAI"],
            ["remover", "dispositivo", "SENAI"],
        ]);
    });

    it("aplica o tema escuro", () => {
        render(<BotaoGerenciar tipo="dispositivo" role="WEG" textos={TEXTOS} tema="escuro" />);

        expect(screen.getByRole("button", { name: "Editar sala" })).toHaveClass("border-white");
        expect(screen.getByRole("button", { name: "Editar sala" }).className).toContain(TEMAS_GERENCIAR.escuro.secundario);
    });
});
