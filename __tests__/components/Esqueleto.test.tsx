/**
 * Testes para src/components/base/Esqueleto.tsx:
 * - Bloco de skeleton escondido de leitores de tela, claro ou escuro
 * - Carregando: status acessível com o texto para leitores de tela
 * - Blocos prontos de cabeçalho e linhas
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { Carregando, Esqueleto, EsqueletoCabecalho, EsqueletoLinhas } from "@/components/base/Esqueleto";

describe("Esqueleto", () => {
    it("é escondido de leitores de tela e usa o brilho claro por padrão", () => {
        render(<Esqueleto className="h-4 w-10" />);

        const bloco = screen.getByTestId("skeleton");
        expect(bloco).toHaveAttribute("aria-hidden", "true");
        expect(bloco).toHaveClass("esqueleto", "h-4", "w-10");
    });

    it("usa o brilho escuro nos cards escuros", () => {
        render(<Esqueleto escuro />);

        expect(screen.getByTestId("skeleton")).toHaveClass("esqueleto-escuro");
    });
});

describe("Carregando", () => {
    it("mostra um status acessível com os blocos dentro", () => {
        render(
            <Carregando>
                <Esqueleto />
            </Carregando>
        );

        const status = screen.getByRole("status");
        expect(status).toHaveAttribute("aria-busy", "true");
        expect(screen.getByText("Carregando a página...")).toBeInTheDocument();
        expect(screen.getAllByTestId("skeleton")).toHaveLength(1);
    });
});

describe("Blocos prontos", () => {
    it("EsqueletoCabecalho mostra título, texto e, se pedido, as ações", () => {
        const { rerender } = render(<EsqueletoCabecalho />);
        expect(screen.getAllByTestId("skeleton")).toHaveLength(3);

        rerender(<EsqueletoCabecalho comAcoes />);
        expect(screen.getAllByTestId("skeleton")).toHaveLength(4);
    });

    it("EsqueletoLinhas mostra a quantidade pedida de linhas", () => {
        const { container } = render(<EsqueletoLinhas quantidade={4} />);

        expect(container.firstElementChild?.children).toHaveLength(4);
    });
});
