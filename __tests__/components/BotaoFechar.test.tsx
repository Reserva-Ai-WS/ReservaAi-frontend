/**
 * Testes para src/components/base/BotaoFechar.tsx:
 * - Rótulo acessível padrão e personalizado
 * - Clique chama onClick
 * - Estado desabilitado não dispara onClick
 * - É sempre type="button" (não envia formulário)
 * - Classes extras são mescladas com as padrão
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BotaoFechar } from "@/components/base/BotaoFechar";

describe("BotaoFechar", () => {
    it("usa 'Fechar formulário' como rótulo acessível padrão", () => {
        render(<BotaoFechar />);

        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeInTheDocument();
    });

    it("aceita um rótulo personalizado", () => {
        render(<BotaoFechar rotulo="Fechar detalhes" />);

        expect(screen.getByRole("button", { name: "Fechar detalhes" })).toBeInTheDocument();
    });

    it("chama onClick ao ser clicado", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<BotaoFechar onClick={onClick} />);

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("não chama onClick quando desabilitado", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<BotaoFechar onClick={onClick} disabled />);

        const botao = screen.getByRole("button", { name: "Fechar formulário" });
        expect(botao).toBeDisabled();

        await user.click(botao);

        expect(onClick).not.toHaveBeenCalled();
    });

    it("é do tipo button para não enviar o formulário em que está", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <BotaoFechar />
            </form>
        );

        const botao = screen.getByRole("button", { name: "Fechar formulário" });
        expect(botao).toHaveAttribute("type", "button");

        await user.click(botao);

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("mantém o tamanho pequeno padrão (30px)", () => {
        render(<BotaoFechar />);

        const botao = screen.getByRole("button", { name: "Fechar formulário" });
        expect(botao.className).toContain("h-[30px]");
        expect(botao.className).toContain("w-[30px]");
    });

    it("mescla classes extras com as padrão", () => {
        render(<BotaoFechar className="right-4 top-4" />);

        const botao = screen.getByRole("button", { name: "Fechar formulário" });
        expect(botao.className).toContain("right-4");
        expect(botao.className).toContain("top-4");
        expect(botao.className).not.toContain("right-6");
    });

    it("esconde o ícone dos leitores de tela", () => {
        const { container } = render(<BotaoFechar />);

        expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });
});
