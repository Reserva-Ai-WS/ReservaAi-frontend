/**
 * Testes para src/components/pagina/CabecalhoPagina.tsx:
 * - Título como h1
 * - Descrição opcional
 * - Área de ações opcional
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { CabecalhoPagina } from "@/components/pagina/CabecalhoPagina";

describe("CabecalhoPagina", () => {
    it("renderiza o título como h1", () => {
        render(<CabecalhoPagina titulo="Minhas Reservas" />);

        expect(screen.getByRole("heading", { level: 1, name: "Minhas Reservas" })).toBeInTheDocument();
    });

    it("mostra a descrição quando informada", () => {
        render(<CabecalhoPagina titulo="Usuários" descricao="Gerencie as contas." />);

        expect(screen.getByText("Gerencie as contas.")).toBeInTheDocument();
    });

    it("não renderiza parágrafo quando não há descrição", () => {
        const { container } = render(<CabecalhoPagina titulo="Usuários" />);

        expect(container.querySelector("p")).toBeNull();
    });

    it("renderiza as ações ao lado do título", () => {
        render(<CabecalhoPagina titulo="Usuários" acoes={<button type="button">Cadastrar usuário</button>} />);

        expect(screen.getByRole("button", { name: "Cadastrar usuário" })).toBeInTheDocument();
    });

    it("aplica classes extras na descrição", () => {
        render(<CabecalhoPagina titulo="Calendário" descricao="Texto" classeDescricao="max-w-lg" />);

        expect(screen.getByText("Texto")).toHaveClass("max-w-lg");
    });
});
