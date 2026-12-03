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
