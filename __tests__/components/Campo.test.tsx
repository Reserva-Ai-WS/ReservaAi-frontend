/**
 * Testes para src/components/form/Campo.tsx:
 * - Rótulo associado ao campo e conteúdo repassado
 * - Erro exibido como alert com id previsível e prioridade sobre a dica
 * - Dica exibida quando não há erro
 * - classeCampo(): variantes normal e de erro, e tamanhos
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { Campo, classeCampo, TAMANHOS_CAMPO } from "@/components/form/Campo";

describe("Campo", () => {
    it("associa o rótulo ao campo e renderiza o conteúdo", () => {
        render(
            <Campo id="email" rotulo="E-mail">
                <input id="email" defaultValue="maria@weg.com" />
            </Campo>
        );

        const campo = screen.getByLabelText("E-mail");
        expect(campo).toHaveValue("maria@weg.com");
        expect(campo).toHaveAttribute("id", "email");
    });

    it("mostra a dica quando não há erro", () => {
        render(
            <Campo id="email" rotulo="E-mail" dica="Use o e-mail corporativo.">
                <input id="email" />
            </Campo>
        );

        expect(screen.getByText("Use o e-mail corporativo.")).toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("mostra o erro como alert e esconde a dica", () => {
        render(
            <Campo
                id="email"
                rotulo="E-mail"
                erro="Informe o e-mail."
                dica="Use o e-mail corporativo."
            >
                <input id="email" />
            </Campo>
        );

        const erro = screen.getByRole("alert");
        expect(erro).toHaveTextContent("Informe o e-mail.");
        expect(erro).toHaveAttribute("id", "email-erro");
        expect(screen.queryByText("Use o e-mail corporativo.")).not.toBeInTheDocument();
    });

    it("não renderiza erro nem dica quando ambos estão ausentes", () => {
        const { container } = render(
            <Campo id="email" rotulo="E-mail">
                <input id="email" />
            </Campo>
        );

        expect(container.querySelectorAll("p")).toHaveLength(0);
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});

describe("classeCampo()", () => {
    it("usa as cores normais sem erro", () => {
        const classe = classeCampo();

        expect(classe).toContain("h-12");
        expect(classe).toContain("border-[#2a2275]");
        expect(classe).toContain("bg-[#f6f5fc]");
        expect(classe).not.toContain("border-red-600");
    });

    it("usa as cores de erro quando há mensagem", () => {
        const classe = classeCampo("Informe o e-mail.");

        expect(classe).toContain("border-red-600");
        expect(classe).toContain("bg-red-50");
        expect(classe).toContain("focus:ring-red-300");
        expect(classe).not.toContain("border-[#2a2275]");
    });

    it.each(Object.keys(TAMANHOS_CAMPO) as (keyof typeof TAMANHOS_CAMPO)[])("aplica o tamanho %s", (tamanho) => {
        const classe = classeCampo(undefined, tamanho);

        for (const parte of TAMANHOS_CAMPO[tamanho].split(" ")) expect(classe).toContain(parte);
    });

    it("mantém as cores de erro em qualquer tamanho", () => {
        const classe = classeCampo("Obrigatório.", "grande");

        expect(classe).toContain("h-[55px]");
        expect(classe).toContain("border-red-600");
        expect(classe).not.toContain("h-12");
    });
});
