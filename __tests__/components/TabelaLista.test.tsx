/**
 * Testes para src/components/pagina/TabelaLista.tsx:
 * - Cabeçalho com as colunas
 * - Erro tem prioridade sobre o resto
 * - Estado vazio substitui a lista
 * - LinhaTabela clicável
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TabelaLista, LinhaTabela } from "@/components/pagina/TabelaLista";

const GRID = "md:grid";

describe("TabelaLista", () => {
    it("renderiza o cabeçalho e as linhas", () => {
        render(
            <TabelaLista colunas={["Nome", "Perfil"]} grade={GRID}>
                <LinhaTabela grade={GRID}>Maria</LinhaTabela>
                <LinhaTabela grade={GRID}>João</LinhaTabela>
            </TabelaLista>
        );

        expect(screen.getByText("Nome")).toBeInTheDocument();
        expect(screen.getByText("Perfil")).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(2);
    });

    it("mostra o erro no lugar da lista", () => {
        render(
            <TabelaLista colunas={["Nome"]} grade={GRID} erro="Falha ao carregar.">
                <LinhaTabela grade={GRID}>Maria</LinhaTabela>
            </TabelaLista>
        );

        expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar.");
        expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });

    it("mostra o estado vazio no lugar da lista", () => {
        render(<TabelaLista colunas={["Nome"]} grade={GRID} vazio={<p>Nada aqui</p>} />);

        expect(screen.getByText("Nada aqui")).toBeInTheDocument();
        expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });

    it("repassa o ref para a lista", () => {
        const ref = React.createRef<HTMLUListElement>();
        render(
            <TabelaLista colunas={["Nome"]} grade={GRID} listaRef={ref}>
                <LinhaTabela grade={GRID}>Maria</LinhaTabela>
            </TabelaLista>
        );

        expect(ref.current?.tagName).toBe("UL");
    });
});

describe("LinhaTabela", () => {
    it("chama onClick e fica com cursor de clique", async () => {
        const user = userEvent.setup();
        const onClick = jest.fn();
        render(<ul><LinhaTabela grade={GRID} onClick={onClick}>Maria</LinhaTabela></ul>);

        const linha = screen.getByRole("listitem");
        expect(linha).toHaveClass("cursor-pointer");
        await user.click(linha);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("não tem cursor de clique sem onClick", () => {
        render(<ul><LinhaTabela grade={GRID}>Maria</LinhaTabela></ul>);

        expect(screen.getByRole("listitem")).not.toHaveClass("cursor-pointer");
    });
});
