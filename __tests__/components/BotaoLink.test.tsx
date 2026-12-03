/**
 * Testes para src/components/base/BotaoLink.tsx:
 * - Texto e type padrão "button"
 * - Variantes sublinhado (padrão) e discreto
 * - Clique, estado desabilitado e atributos repassados (title)
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BotaoLink } from "@/components/base/BotaoLink";

describe("BotaoLink", () => {
    it("renderiza o texto como botão do tipo button", () => {
        render(<BotaoLink>Tentar novamente</BotaoLink>);

        const botao = screen.getByRole("button", { name: "Tentar novamente" });
        expect(botao).toHaveAttribute("type", "button");
    });

    it("é sublinhado por padrão", () => {
        render(<BotaoLink>Voltar</BotaoLink>);

        expect(screen.getByRole("button", { name: "Voltar" }).className).toMatch(/(^| )underline( |$)/);
    });

    it("na variante discreta só sublinha ao passar o mouse", () => {
        render(<BotaoLink variante="discreto">Editar</BotaoLink>);

        const classes = screen.getByRole("button", { name: "Editar" }).className;
        expect(classes).toContain("hover:underline");
        expect(classes).not.toMatch(/(^| )underline( |$)/);
    });

    it("chama onClick ao ser clicado", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<BotaoLink onClick={onClick}>Remover</BotaoLink>);

        await user.click(screen.getByRole("button", { name: "Remover" }));

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("não chama onClick quando desabilitado e repassa o title", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<BotaoLink onClick={onClick} disabled title="Sem permissão">Remover</BotaoLink>);

        const botao = screen.getByRole("button", { name: "Remover" });
        expect(botao).toBeDisabled();
        expect(botao).toHaveAttribute("title", "Sem permissão");
        await user.click(botao);

        expect(onClick).not.toHaveBeenCalled();
    });

    it("permite sobrescrever a cor e o tamanho do texto", () => {
        render(<BotaoLink className="text-base text-[#0000A5]">Voltar</BotaoLink>);

        const classes = screen.getByRole("button", { name: "Voltar" }).className;
        expect(classes).toContain("text-[#0000A5]");
        expect(classes).not.toContain("text-[#073780]");
    });
});
