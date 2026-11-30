/**
 * Testes para src/components/form/GrupoAlternancia.tsx:
 * - Grupo nomeado com um botão por opção
 * - aria-pressed marca a opção ativa
 * - Clique troca a opção
 * - Estado desabilitado
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Keyboard, ListChecks } from "lucide-react";
import { GrupoAlternancia } from "@/components/form/GrupoAlternancia";

type Modo = "selecionar" | "digitar";

function Controlado({ disabled = false }: { disabled?: boolean }) {
    const [modo, setModo] = useState<Modo>("selecionar");
    return (
        <GrupoAlternancia<Modo>
            rotulo="Forma de selecionar dispositivos"
            valor={modo}
            onChange={setModo}
            disabled={disabled}
            opcoes={[
                { valor: "selecionar", rotulo: "Selecionar dispositivos", icone: ListChecks },
                { valor: "digitar", rotulo: "Digitar códigos", icone: Keyboard },
            ]}
        />
    );
}

describe("GrupoAlternancia", () => {
    it("renderiza um grupo nomeado com um botão por opção", () => {
        render(<Controlado />);

        expect(screen.getByRole("group", { name: "Forma de selecionar dispositivos" })).toBeInTheDocument();
        expect(screen.getAllByRole("button")).toHaveLength(2);
    });

    it("marca a opção ativa com aria-pressed", () => {
        render(<Controlado />);

        expect(screen.getByRole("button", { name: "Selecionar dispositivos" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: "Digitar códigos" })).toHaveAttribute("aria-pressed", "false");
    });

    it("troca a opção ao clicar", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        await user.click(screen.getByRole("button", { name: "Digitar códigos" }));

        expect(screen.getByRole("button", { name: "Digitar códigos" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: "Selecionar dispositivos" })).toHaveAttribute("aria-pressed", "false");
    });

    it("desabilita todas as opções", () => {
        render(<Controlado disabled />);

        for (const botao of screen.getAllByRole("button")) expect(botao).toBeDisabled();
    });

    it("usa o tamanho compacto com botões em linha", () => {
        render(
            <GrupoAlternancia<Modo>
                rotulo="Filtrar"
                tamanho="compacto"
                valor="selecionar"
                onChange={jest.fn()}
                opcoes={[
                    { valor: "selecionar", rotulo: "Selecionar" },
                    { valor: "digitar", rotulo: "Digitar" },
                ]}
            />
        );

        expect(screen.getByRole("group", { name: "Filtrar" })).toHaveClass("flex-wrap");
        expect(screen.getByRole("button", { name: "Selecionar" })).toHaveClass("h-9");
    });
});
