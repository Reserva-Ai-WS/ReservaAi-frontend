/**
 * Testes para src/components/Paginacao.tsx:
 * - Não renderiza com total zero
 * - Contagem "Mostrando X–Y de Z" e unidades singular/plural
 * - Botões de página, anterior e próximo com os limites corretos
 * - Recolhimento com reticências quando há muitas páginas
 */
import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Paginacao } from "@/components/Paginacao";

function renderizar(over: Partial<React.ComponentProps<typeof Paginacao>> = {}) {
    const onChange = over.onChange ?? jest.fn();
    render(
        <Paginacao
            pagina={over.pagina ?? 1}
            porPagina={over.porPagina ?? 10}
            total={over.total ?? 25}
            onChange={onChange}
            unidade={over.unidade}
        />
    );
    return onChange;
}

function nav() {
    return screen.getByRole("navigation", { name: "Paginação" });
}

// ===========================================================================
// 1. ESTADOS
// ===========================================================================
describe("Paginacao — Estados", () => {
    it("não renderiza quando não há itens", () => {
        const { container } = render(
            <Paginacao pagina={1} porPagina={10} total={0} onChange={jest.fn()} />
        );

        expect(container).toBeEmptyDOMElement();
    });

    it("usa as unidades padrão (item/itens)", () => {
        renderizar({ total: 25, porPagina: 10 });

        expect(screen.getByText("Mostrando 1–10 de 25 itens")).toBeInTheDocument();
    });

    it("usa o singular quando há um item", () => {
        renderizar({ total: 1, porPagina: 10, unidade: ["usuário", "usuários"] });

        expect(screen.getByText("Mostrando 1–1 de 1 usuário")).toBeInTheDocument();
    });

    it("usa o plural quando há vários itens", () => {
        renderizar({ total: 3, porPagina: 10, unidade: ["reserva", "reservas"] });

        expect(screen.getByText("Mostrando 1–3 de 3 reservas")).toBeInTheDocument();
    });
});

// ===========================================================================
// 2. CONTAGEM POR PÁGINA
// ===========================================================================
describe("Paginacao — Contagem", () => {
    it("calcula o intervalo da primeira página", () => {
        renderizar({ pagina: 1, porPagina: 10, total: 25 });

        expect(screen.getByText("Mostrando 1–10 de 25 itens")).toBeInTheDocument();
    });

    it("calcula o intervalo da página do meio", () => {
        renderizar({ pagina: 2, porPagina: 10, total: 25 });

        expect(screen.getByText("Mostrando 11–20 de 25 itens")).toBeInTheDocument();
    });

    it("limita o último item ao total na última página", () => {
        renderizar({ pagina: 3, porPagina: 10, total: 25 });

        expect(screen.getByText("Mostrando 21–25 de 25 itens")).toBeInTheDocument();
    });
});

// ===========================================================================
// 3. NAVEGAÇÃO
// ===========================================================================
describe("Paginacao — Navegação", () => {
    it("desabilita anterior e próximo quando há uma só página", () => {
        renderizar({ pagina: 1, porPagina: 10, total: 5 });

        expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Próxima página" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "1" })).toHaveAttribute(
            "aria-current",
            "page"
        );
    });

    it("desabilita anterior na primeira página", () => {
        renderizar({ pagina: 1, porPagina: 10, total: 25 });

        expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Próxima página" })).toBeEnabled();
    });

    it("desabilita próximo na última página", () => {
        renderizar({ pagina: 3, porPagina: 10, total: 25 });

        expect(screen.getByRole("button", { name: "Próxima página" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Página anterior" })).toBeEnabled();
    });

    it("navega ao clicar no número da página", async () => {
        const user = userEvent.setup();
        const onChange = renderizar({ pagina: 1, porPagina: 10, total: 25 });

        await user.click(screen.getByRole("button", { name: "2" }));

        expect(onChange).toHaveBeenCalledWith(2);
    });

    it("navega pelos botões anterior e próximo", async () => {
        const user = userEvent.setup();
        const onChange = renderizar({ pagina: 2, porPagina: 10, total: 25 });

        await user.click(screen.getByRole("button", { name: "Página anterior" }));
        expect(onChange).toHaveBeenCalledWith(1);

        await user.click(screen.getByRole("button", { name: "Próxima página" }));
        expect(onChange).toHaveBeenCalledWith(3);
    });

    it("marca apenas a página atual com aria-current", () => {
        renderizar({ pagina: 2, porPagina: 10, total: 25 });

        expect(screen.getByRole("button", { name: "2" })).toHaveAttribute(
            "aria-current",
            "page"
        );
        expect(screen.getByRole("button", { name: "1" })).not.toHaveAttribute(
            "aria-current"
        );
        expect(screen.getByRole("button", { name: "3" })).not.toHaveAttribute(
            "aria-current"
        );
    });
});

// ===========================================================================
// 4. MUITAS PÁGINAS
// ===========================================================================
describe("Paginacao — Recolhimento", () => {
    it("mostra todas as páginas quando são até cinco", () => {
        renderizar({ pagina: 1, porPagina: 10, total: 50 });

        const botoes = within(nav())
            .getAllByRole("button")
            .map((b) => b.getAttribute("aria-label") ?? b.textContent);
        expect(botoes).toEqual(["Página anterior", "1", "2", "3", "4", "5", "Próxima página"]);
    });

    it("recolhe as páginas distantes com reticências", () => {
        renderizar({ pagina: 10, porPagina: 10, total: 200 });

        const numeros = within(nav())
            .getAllByRole("button")
            .map((b) => b.textContent)
            .filter((t) => t !== null && t !== "");
        expect(numeros).toEqual(["1", "9", "10", "11", "20"]);
        expect(screen.getAllByText("…")).toHaveLength(2);
    });

    it("mostra apenas uma reticência perto do início", () => {
        renderizar({ pagina: 2, porPagina: 10, total: 200 });

        expect(screen.getAllByText("…")).toHaveLength(1);
        expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "20" })).toBeInTheDocument();
    });
});
