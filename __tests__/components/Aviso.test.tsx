/**
 * Testes para src/components/base/Aviso.tsx:
 * - Conteúdo simples e composto
 * - Variantes info (padrão) e erro
 * - Ícone escondido dos leitores de tela
 * - Atributos repassados (id, aria-live) e classes extras
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { Aviso } from "@/components/base/Aviso";

describe("Aviso", () => {
    it("renderiza o texto do aviso", () => {
        render(<Aviso>Qualquer usuário poderá reservar essa sala</Aviso>);

        expect(screen.getByText("Qualquer usuário poderá reservar essa sala")).toBeInTheDocument();
    });

    it("aceita conteúdo composto", () => {
        render(
            <Aviso>
                <p>O usuário perde o acesso ao sistema.</p>
                <p>Todas as reservas deste usuário também serão removidas.</p>
            </Aviso>
        );

        expect(screen.getByText("O usuário perde o acesso ao sistema.")).toBeInTheDocument();
        expect(screen.getByText("Todas as reservas deste usuário também serão removidas.")).toBeInTheDocument();
    });

    it("usa a variante info por padrão", () => {
        const { container } = render(<Aviso>Info</Aviso>);

        expect((container.firstChild as HTMLElement).className).toContain("bg-[#e8eef9]");
    });

    it("na variante erro usa o fundo vermelho", () => {
        const { container } = render(<Aviso variante="erro">Motivo da recusa</Aviso>);

        const caixa = container.firstChild as HTMLElement;
        expect(caixa.className).toContain("bg-red-50");
        expect(caixa.className).not.toContain("bg-[#e8eef9]");
    });

    it("esconde o ícone dos leitores de tela", () => {
        const { container } = render(<Aviso>Info</Aviso>);

        expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });

    it("repassa id, aria-live e classes extras", () => {
        const { container } = render(<Aviso id="mru-notice" aria-live="polite" className="mt-6">Info</Aviso>);

        const caixa = container.firstChild as HTMLElement;
        expect(caixa).toHaveAttribute("id", "mru-notice");
        expect(caixa).toHaveAttribute("aria-live", "polite");
        expect(caixa.className).toContain("mt-6");
    });
});
