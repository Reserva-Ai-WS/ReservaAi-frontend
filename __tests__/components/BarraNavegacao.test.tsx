/**
 * Testes para src/components/layout/BarraNavegacao.tsx:
 * - Começa parada; ao clicar num link interno para outra página, passa a carregar
 * - Ignora links externos, da mesma página e cliques com Ctrl
 * - Ao mudar de página, conclui e depois para
 */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";

let mockPathname = "/teste-atual";

jest.mock("next/navigation", () => ({
    usePathname: () => mockPathname,
}));

import { BarraNavegacao } from "@/components/layout/BarraNavegacao";

const semNavegar = (evento: React.MouseEvent) => evento.preventDefault();

function Pagina() {
    return (
        <>
            <BarraNavegacao />
            <a href="/teste-outra" onClick={semNavegar}>interno</a>
            <a href="https://exemplo.com/outra" onClick={semNavegar}>externo</a>
            <a href="/teste-atual" onClick={semNavegar}>mesma</a>
        </>
    );
}

const estado = () => screen.getByTestId("barra-navegacao").getAttribute("data-estado");

beforeEach(() => {
    mockPathname = "/teste-atual";
    window.history.replaceState({}, "", "/teste-atual");
});

describe("BarraNavegacao", () => {
    it("começa parada", () => {
        render(<Pagina />);

        expect(estado()).toBe("parada");
    });

    it("carrega ao clicar num link interno para outra página", () => {
        render(<Pagina />);

        fireEvent.click(screen.getByText("interno"));

        expect(estado()).toBe("carregando");
    });

    it("ignora links externos, da mesma página e cliques com Ctrl", () => {
        render(<Pagina />);

        fireEvent.click(screen.getByText("externo"));
        fireEvent.click(screen.getByText("mesma"));
        fireEvent.click(screen.getByText("interno"), { ctrlKey: true });

        expect(estado()).toBe("parada");
    });

    it("conclui quando a página muda e depois para", () => {
        jest.useFakeTimers();
        const { rerender } = render(<Pagina />);
        fireEvent.click(screen.getByText("interno"));

        mockPathname = "/teste-outra";
        rerender(<Pagina />);
        expect(estado()).toBe("concluindo");

        act(() => {
            jest.advanceTimersByTime(600);
        });
        expect(estado()).toBe("parada");
        jest.useRealTimers();
    });
});
