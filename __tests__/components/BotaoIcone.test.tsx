/**
 * Testes para src/components/base/BotaoIcone.tsx:
 * - Nome acessível vem do rótulo; ícone escondido
 * - type=button por padrão
 * - Clique e estado desabilitado
 * - Variantes e tamanhos
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Plus } from "lucide-react";
import { BotaoIcone, TAMANHOS_BOTAO_ICONE, VARIANTES_BOTAO_ICONE } from "@/components/base/BotaoIcone";

describe("BotaoIcone", () => {
    it("usa o rótulo como nome acessível e esconde o ícone", () => {
        const { container } = render(<BotaoIcone rotulo="Adicionar código" icone={Plus} />);

        expect(screen.getByRole("button", { name: "Adicionar código" })).toHaveAttribute("type", "button");
        expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });

    it("chama onClick e respeita o estado desabilitado", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        const { rerender } = render(<BotaoIcone rotulo="Adicionar" icone={Plus} onClick={onClick} />);

        await user.click(screen.getByRole("button", { name: "Adicionar" }));
        expect(onClick).toHaveBeenCalledTimes(1);

        rerender(<BotaoIcone rotulo="Adicionar" icone={Plus} onClick={onClick} disabled />);
        await user.click(screen.getByRole("button", { name: "Adicionar" }));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it.each(Object.keys(VARIANTES_BOTAO_ICONE) as (keyof typeof VARIANTES_BOTAO_ICONE)[])("aplica a variante %s", (variante) => {
        render(<BotaoIcone rotulo="Ação" icone={Plus} variante={variante} />);

        const primeira = VARIANTES_BOTAO_ICONE[variante].split(" ")[0];
        expect(screen.getByRole("button", { name: "Ação" }).className).toContain(primeira);
    });

    it.each(Object.keys(TAMANHOS_BOTAO_ICONE) as (keyof typeof TAMANHOS_BOTAO_ICONE)[])("aplica o tamanho %s", (tamanho) => {
        render(<BotaoIcone rotulo="Ação" icone={Plus} tamanho={tamanho} />);

        expect(screen.getByRole("button", { name: "Ação" }).className).toContain(TAMANHOS_BOTAO_ICONE[tamanho].caixa);
    });
});
