/**
 * Testes para src/components/base/ContadorBolinha.tsx:
 * - Mostra o número
 * - aria-label com a unidade
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { ContadorBolinha } from "@/components/base/ContadorBolinha";

describe("ContadorBolinha", () => {
    it("mostra o total com a unidade no aria-label", () => {
        render(<ContadorBolinha total={3} unidade="reservas" />);

        expect(screen.getByLabelText("3 reservas")).toHaveTextContent("3");
    });

    it("usa 'itens' como unidade padrão", () => {
        render(<ContadorBolinha total={0} />);

        expect(screen.getByLabelText("0 itens")).toBeInTheDocument();
    });
});
