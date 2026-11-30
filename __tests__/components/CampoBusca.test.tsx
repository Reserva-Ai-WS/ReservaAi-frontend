/**
 * Testes para src/components/form/CampoBusca.tsx:
 * - Rótulo acessível (aria-label) e placeholder
 * - Digitação dispara onChange
 * - Ícone de lupa escondido dos leitores de tela
 * - Classes do container e do input
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CampoBusca } from "@/components/form/CampoBusca";

function Controlado() {
    const [busca, setBusca] = useState("");
    return (
        <>
            <CampoBusca rotulo="Pesquisar reservas" placeholder="Pesquisar..." value={busca} onChange={(e) => setBusca(e.target.value)} />
            <p data-testid="termo">{busca}</p>
        </>
    );
}

describe("CampoBusca", () => {
    it("usa o rótulo como nome acessível e mostra o placeholder", () => {
        render(<Controlado />);

        const input = screen.getByRole("textbox", { name: "Pesquisar reservas" });
        expect(input).toHaveAttribute("placeholder", "Pesquisar...");
    });

    it("repassa o texto digitado", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        await user.type(screen.getByRole("textbox", { name: "Pesquisar reservas" }), "notebook");

        expect(screen.getByTestId("termo")).toHaveTextContent("notebook");
    });

    it("esconde a lupa dos leitores de tela", () => {
        const { container } = render(<Controlado />);

        expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });

    it("aplica as classes do container e do input", () => {
        const { container } = render(
            <CampoBusca rotulo="Buscar" classeContainer="w-72" className="h-9" value="" onChange={() => {}} />
        );

        expect((container.firstChild as HTMLElement).className).toContain("w-72");
        expect(screen.getByRole("textbox", { name: "Buscar" }).className).toContain("h-9");
        expect(screen.getByRole("textbox", { name: "Buscar" }).className).not.toContain("h-10");
    });
});
