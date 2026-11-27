/**
 * Testes para src/components/card/CardResumo.tsx:
 * - Ícone, título, subtítulo e detalhe
 * - Partes opcionais não renderizadas quando ausentes
 * - Acessório à direita (ex.: selo de status)
 * - Classes extras
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { CardResumo } from "@/components/card/CardResumo";

describe("CardResumo", () => {
    it("renderiza ícone, título, subtítulo e detalhe", () => {
        render(
            <CardResumo
                icone={<span data-testid="icone" />}
                titulo="Sala de Conectividade"
                subtitulo="10/11/2026 · 14:00 às 16:00"
                detalhe="Igor Rebello · Docente · Aula prática"
            />
        );

        expect(screen.getByTestId("icone")).toBeInTheDocument();
        expect(screen.getByText("Sala de Conectividade")).toBeInTheDocument();
        expect(screen.getByText("10/11/2026 · 14:00 às 16:00")).toBeInTheDocument();
        expect(screen.getByText("Igor Rebello · Docente · Aula prática")).toBeInTheDocument();
    });

    it("não renderiza subtítulo nem detalhe quando ausentes", () => {
        const { container } = render(<CardResumo icone={null} titulo="Notebook Dell" />);

        expect(container.querySelectorAll("p")).toHaveLength(1);
    });

    it("não renderiza o detalhe quando vier nulo", () => {
        const { container } = render(<CardResumo icone={null} titulo="Tablet" subtitulo="2 unidades" detalhe={null} />);

        expect(container.querySelectorAll("p")).toHaveLength(2);
    });

    it("renderiza o acessório ao lado do título", () => {
        render(<CardResumo icone={null} titulo="Sala 3" acessorio={<span>Aprovada</span>} />);

        expect(screen.getByText("Aprovada")).toBeInTheDocument();
    });

    it("mescla classes extras", () => {
        const { container } = render(<CardResumo icone={null} titulo="Sala 3" className="mb-[18px]" />);

        expect((container.firstChild as HTMLElement).className).toContain("mb-[18px]");
    });
});
