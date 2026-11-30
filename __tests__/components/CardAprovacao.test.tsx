/**
 * Testes para src/components/card/CardAprovacao.tsx:
 * - Item de lista com título (h3), período e solicitante
 * - Ícone do tipo de recurso
 * - Selos e ações recebidos
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CardAprovacao } from "@/components/card/CardAprovacao";

function renderCard(props: Partial<React.ComponentProps<typeof CardAprovacao>> = {}) {
    return render(
        <ul>
            <CardAprovacao
                tipo="SALA"
                titulo="Sala de Conectividade"
                periodo="09/11/2026 · 14:00 às 16:00"
                solicitante="Ana Paula Souza · Docente · Aula prática"
                {...props}
            />
        </ul>
    );
}

describe("CardAprovacao", () => {
    it("renderiza um item de lista com título, período e solicitante", () => {
        renderCard();

        expect(screen.getByRole("listitem")).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 3, name: "Sala de Conectividade" })).toBeInTheDocument();
        expect(screen.getByText("09/11/2026 · 14:00 às 16:00")).toBeInTheDocument();
        expect(screen.getByText("Ana Paula Souza · Docente · Aula prática")).toBeInTheDocument();
    });

    it("mostra o ícone do tipo de recurso", () => {
        const { container } = renderCard({ tipo: "NOTEBOOK" });

        expect(container.querySelector('[data-tipo="NOTEBOOK"]')).toBeInTheDocument();
    });

    it("renderiza os selos e as ações recebidos", async () => {
        const user = userEvent.setup();
        const onAprovar = jest.fn();
        renderCard({
            selos: <span>Pré-Aprovado pelo SENAI</span>,
            acoes: <button type="button" onClick={onAprovar}>Aprovar</button>,
        });

        expect(screen.getByText("Pré-Aprovado pelo SENAI")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Aprovar" }));
        expect(onAprovar).toHaveBeenCalledTimes(1);
    });
});
