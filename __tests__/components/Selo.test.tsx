/**
 * Testes para src/components/base/Selo.tsx:
 * - Conteúdo (texto e ícone)
 * - Cores e formatos
 * - Sem cor: só as classes recebidas
 * - Atributos repassados (data-testid)
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { Selo, CORES_SELO, FORMATOS_SELO } from "@/components/base/Selo";

describe("Selo", () => {
    it("renderiza o conteúdo recebido", () => {
        render(<Selo><svg data-testid="icone" /> Dispositivo</Selo>);

        expect(screen.getByText("Dispositivo")).toBeInTheDocument();
        expect(screen.getByTestId("icone")).toBeInTheDocument();
    });

    it("usa o formato etiqueta por padrão", () => {
        render(<Selo>Docente</Selo>);

        expect(screen.getByText("Docente").className).toContain("h-7");
    });

    it.each(Object.keys(CORES_SELO) as (keyof typeof CORES_SELO)[])("aplica a cor %s", (cor) => {
        render(<Selo cor={cor}>Rótulo</Selo>);

        expect(screen.getByText("Rótulo").className).toContain(CORES_SELO[cor].split(" ")[0]);
    });

    it.each(Object.keys(FORMATOS_SELO) as (keyof typeof FORMATOS_SELO)[])("aplica o formato %s", (formato) => {
        render(<Selo formato={formato}>Rótulo</Selo>);

        expect(screen.getByText("Rótulo").className).toContain(FORMATOS_SELO[formato].split(" ")[2]);
    });

    it("sem cor usa só as classes recebidas", () => {
        render(<Selo className="bg-amber-100 text-amber-800">Pendente</Selo>);

        const classes = screen.getByText("Pendente").className;
        expect(classes).toContain("bg-amber-100");
        expect(classes).not.toContain("bg-blue-100");
    });

    it("repassa atributos extras", () => {
        render(<Selo cor="verde" data-testid="status-12345">Disponível</Selo>);

        expect(screen.getByTestId("status-12345")).toHaveTextContent("Disponível");
    });
});
