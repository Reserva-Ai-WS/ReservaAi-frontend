/**
 * Testes para src/components/base/Botao.tsx:
 * - Texto, type padrão "button" e type "submit"
 * - Variantes (primário e secundário) e tamanhos
 * - Clique e estado desabilitado
 * - Estado carregando: spinner, aria-busy, desabilitado e texto alternativo
 * - Mescla de classes extras
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Botao, TAMANHOS_BOTAO, VARIANTES_BOTAO } from "@/components/base/Botao";

describe("Botao", () => {
    it("renderiza o texto recebido", () => {
        render(<Botao>Salvar alterações</Botao>);

        expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeInTheDocument();
    });

    it("é type=button por padrão para não enviar formulários", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<form onSubmit={onSubmit}><Botao>Cancelar</Botao></form>);

        const botao = screen.getByRole("button", { name: "Cancelar" });
        expect(botao).toHaveAttribute("type", "button");

        await user.click(botao);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("envia o formulário quando type=submit", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<form onSubmit={onSubmit}><Botao type="submit">Enviar</Botao></form>);

        await user.click(screen.getByRole("button", { name: "Enviar" }));

        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it("usa a variante primária e o tamanho médio por padrão", () => {
        render(<Botao>Ok</Botao>);

        const botao = screen.getByRole("button", { name: "Ok" });
        expect(botao.className).toContain("bg-[#003078]");
        expect(botao.className).toContain("h-12");
    });

    it.each(Object.keys(VARIANTES_BOTAO) as (keyof typeof VARIANTES_BOTAO)[])(
        "aplica as classes da variante %s",
        (variante) => {
            render(<Botao variante={variante}>Ok</Botao>);

            const primeiraClasse = VARIANTES_BOTAO[variante].split(" ")[0];
            expect(screen.getByRole("button", { name: "Ok" }).className).toContain(primeiraClasse);
        }
    );

    it.each(Object.keys(TAMANHOS_BOTAO) as (keyof typeof TAMANHOS_BOTAO)[])(
        "aplica as classes do tamanho %s",
        (tamanho) => {
            render(<Botao tamanho={tamanho}>Ok</Botao>);

            const altura = TAMANHOS_BOTAO[tamanho].split(" ")[0];
            expect(screen.getByRole("button", { name: "Ok" }).className).toContain(altura);
        }
    );

    it("chama onClick ao ser clicado", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<Botao onClick={onClick}>Aprovar</Botao>);

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("não chama onClick quando desabilitado", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<Botao onClick={onClick} disabled>Aprovar</Botao>);

        const botao = screen.getByRole("button", { name: "Aprovar" });
        expect(botao).toBeDisabled();
        await user.click(botao);

        expect(onClick).not.toHaveBeenCalled();
    });

    it("não mostra spinner nem aria-busy fora do carregamento", () => {
        render(<Botao>Aprovar</Botao>);

        expect(screen.queryByTestId("botao-carregando")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Aprovar" })).not.toHaveAttribute("aria-busy");
    });

    it("no carregamento mostra spinner, fica desabilitado e com aria-busy", () => {
        render(<Botao carregando>Aprovar</Botao>);

        const botao = screen.getByRole("button", { name: "Aprovar" });
        expect(botao).toBeDisabled();
        expect(botao).toHaveAttribute("aria-busy", "true");
        expect(screen.getByTestId("botao-carregando")).toBeInTheDocument();
    });

    it("troca pelo texto de carregamento quando informado", () => {
        render(<Botao carregando textoCarregando="Aprovando...">Aprovar</Botao>);

        expect(screen.getByRole("button", { name: "Aprovando..." })).toBeInTheDocument();
        expect(screen.queryByText("Aprovar")).not.toBeInTheDocument();
    });

    it("mescla classes extras, deixando a extra prevalecer", () => {
        render(<Botao className="h-9 w-full">Ok</Botao>);

        const botao = screen.getByRole("button", { name: "Ok" });
        expect(botao.className).toContain("w-full");
        expect(botao.className).toContain("h-9");
        expect(botao.className).not.toContain("h-12");
    });
});
