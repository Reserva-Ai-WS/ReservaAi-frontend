/**
 * Testes para src/components/base/EstadoVazio.tsx:
 * - Descrição sempre visível
 * - Ícone, título e ação opcionais
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { CalendarX } from "lucide-react";
import { EstadoVazio } from "@/components/base/EstadoVazio";

describe("EstadoVazio", () => {
    it("mostra apenas a descrição no modo simples", () => {
        render(<EstadoVazio descricao="Nenhum usuário cadastrado." />);

        expect(screen.getByText("Nenhum usuário cadastrado.")).toBeInTheDocument();
        expect(screen.queryByTestId("estado-vazio-icone")).not.toBeInTheDocument();
    });

    it("mostra ícone, título e ação quando informados", () => {
        render(
            <EstadoVazio
                icone={CalendarX}
                titulo="Você ainda não tem reservas"
                descricao="A reserva aparece aqui."
                acao={<button type="button">Ver calendário de reservas</button>}
            />
        );

        expect(screen.getByTestId("estado-vazio-icone")).toHaveAttribute("aria-hidden", "true");
        expect(screen.getByText("Você ainda não tem reservas")).toBeInTheDocument();
        expect(screen.getByText("A reserva aparece aqui.")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Ver calendário de reservas" })).toBeInTheDocument();
    });
});
