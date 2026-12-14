/**
 * Testes para src/hooks/usePaginacao:
 * - A página escolhida permanece após a troca (voltarAoInicio precisa ser estável)
 * - A busca continua voltando para a primeira página quando o termo muda
 */
import React, { useEffect, useMemo } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePaginacao } from "@/hooks/usePaginacao";
import { Paginacao } from "@/components/Paginacao";

const ITENS = Array.from({ length: 15 }, (_, i) => `item-${i + 1}`);

function ListaPaginada({ busca }: { busca: string }) {
    const filtrados = useMemo(() => ITENS.filter((item) => item.includes(busca)), [busca]);
    const { listaRef, itens, paginacao, voltarAoInicio } = usePaginacao(filtrados, false);

    useEffect(() => {
        voltarAoInicio();
    }, [busca, voltarAoInicio]);

    return (
        <div>
            <ul ref={listaRef}>
                {itens.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <Paginacao {...paginacao} />
        </div>
    );
}

describe("usePaginacao — estabilidade da paginação", () => {
    it("mantém a página selecionada ao avançar", async () => {
        const user = userEvent.setup();
        render(<ListaPaginada busca="" />);

        expect(screen.getByText("item-1")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Próxima página" }));

        expect(screen.getByText("item-7")).toBeInTheDocument();
        expect(screen.queryByText("item-1")).not.toBeInTheDocument();
    });

    it("volta para a primeira página quando a busca muda", async () => {
        const user = userEvent.setup();
        const { rerender } = render(<ListaPaginada busca="" />);

        await user.click(screen.getByRole("button", { name: "Próxima página" }));
        expect(screen.getByText("item-7")).toBeInTheDocument();

        rerender(<ListaPaginada busca="item-" />);

        expect(screen.getByText("item-1")).toBeInTheDocument();
        expect(screen.queryByText("item-7")).not.toBeInTheDocument();
    });
});

describe("usePaginacao — celular (Mostrar mais)", () => {
    const ORIGINAL = window.matchMedia;
    const MUITOS = Array.from({ length: 25 }, (_, i) => `linha-${i + 1}`);

    beforeEach(() => {
        window.matchMedia = jest.fn().mockImplementation((query: string) => ({
            matches: true,
            media: query,
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
        })) as unknown as typeof window.matchMedia;
    });

    afterEach(() => {
        window.matchMedia = ORIGINAL;
    });

    function ListaCelular({ busca = "" }: { busca?: string }) {
        const filtrados = useMemo(() => MUITOS.filter((item) => item.includes(busca)), [busca]);
        const { listaRef, itens, celular, maisItens, voltarAoInicio } = usePaginacao(filtrados, true);

        useEffect(() => {
            voltarAoInicio();
        }, [busca, voltarAoInicio]);

        return (
            <div>
                <span>{celular ? "modo celular" : "modo computador"}</span>
                <ul ref={listaRef}>
                    {itens.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <button type="button" onClick={maisItens.onMostrarMais}>
                    mais ({maisItens.mostrando}/{maisItens.total})
                </button>
            </div>
        );
    }

    it("começa com 10 itens e soma mais 10 a cada clique", async () => {
        const user = userEvent.setup();
        render(<ListaCelular />);

        expect(screen.getByText("modo celular")).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(10);

        await user.click(screen.getByRole("button", { name: "mais (10/25)" }));
        expect(screen.getAllByRole("listitem")).toHaveLength(20);

        await user.click(screen.getByRole("button", { name: "mais (20/25)" }));
        expect(screen.getAllByRole("listitem")).toHaveLength(25);
        expect(screen.getByRole("button", { name: "mais (25/25)" })).toBeInTheDocument();
    });

    it("volta para 10 itens quando a busca muda", async () => {
        const user = userEvent.setup();
        const { rerender } = render(<ListaCelular />);

        await user.click(screen.getByRole("button", { name: /mais/ }));
        expect(screen.getAllByRole("listitem")).toHaveLength(20);

        rerender(<ListaCelular busca="linha-" />);

        expect(screen.getAllByRole("listitem")).toHaveLength(10);
    });
});
