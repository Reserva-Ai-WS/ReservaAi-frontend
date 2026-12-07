/**
 * Testes para as páginas de estado do App Router:
 * - src/app/(app)/loading.tsx: skeleton acessível enquanto a página carrega
 * - src/app/(app)/error.tsx: erro 500 amigável com botão para tentar de novo
 * - ConteudoErroGlobal (usado por src/app/global-error.tsx): erro na estrutura principal da aplicação
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CarregandoPagina from "@/app/(app)/loading";
import ErroDaPagina from "@/app/(app)/error";
import { ConteudoErroGlobal } from "@/components/layout/ConteudoErroGlobal";
import { ERRO_SERVIDOR } from "@/lib/problem";

let consoleError: jest.SpyInstance;

beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    consoleError.mockRestore();
});

describe("loading.tsx", () => {
    it("mostra um status acessível de carregamento", () => {
        render(<CarregandoPagina />);

        const status = screen.getByRole("status");
        expect(status).toHaveAttribute("aria-busy", "true");
        expect(screen.getByText("Carregando a página...")).toBeInTheDocument();
    });

    it("mostra os blocos de skeleton", () => {
        render(<CarregandoPagina />);

        expect(screen.getAllByTestId("skeleton").length).toBeGreaterThanOrEqual(6);
    });
});

describe("error.tsx", () => {
    it("mostra a mensagem de erro 500 amigável", () => {
        render(<ErroDaPagina error={new Error("falha")} reset={jest.fn()} />);

        expect(screen.getByRole("alert")).toBeInTheDocument();
        expect(screen.getByText("ERRO 500")).toBeInTheDocument();
        expect(screen.getByText(ERRO_SERVIDOR)).toBeInTheDocument();
    });

    it("não mostra o erro técnico para o usuário", () => {
        render(<ErroDaPagina error={new Error("NullPointerException em ReservationService")} reset={jest.fn()} />);

        expect(screen.queryByText(/NullPointerException/)).not.toBeInTheDocument();
    });

    it("mostra o código do erro quando o Next informa o digest", () => {
        const erro = Object.assign(new Error("falha"), { digest: "abc123" });
        render(<ErroDaPagina error={erro} reset={jest.fn()} />);

        expect(screen.getByText("Código do erro: abc123")).toBeInTheDocument();
    });

    it("tenta carregar de novo ao clicar no botão", async () => {
        const reset = jest.fn();
        render(<ErroDaPagina error={new Error("falha")} reset={reset} />);

        await userEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));

        expect(reset).toHaveBeenCalledTimes(1);
    });

    it("registra o erro no console", () => {
        const erro = new Error("falha");
        render(<ErroDaPagina error={erro} reset={jest.fn()} />);

        expect(consoleError).toHaveBeenCalledWith(erro);
    });
});

describe("ConteudoErroGlobal (global-error.tsx)", () => {
    it("mostra a mensagem e tenta de novo ao clicar no botão", async () => {
        const reset = jest.fn();
        render(<ConteudoErroGlobal error={new Error("falha")} reset={reset} />);

        expect(screen.getByText("O Reserva Aí está com problemas no momento")).toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

        expect(reset).toHaveBeenCalledTimes(1);
    });
});
