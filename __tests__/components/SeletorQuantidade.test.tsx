/**
 * Testes para src/components/form/SeletorQuantidade.tsx:
 * - Rótulo associado ao input e nomes acessíveis dos botões
 * - + e - alteram o valor respeitando mínimo e máximo
 * - Digitação: só números, vazio volta ao mínimo, acima do máximo é limitado
 * - Estados desabilitados (disabled e aumentarDesabilitado)
 * - Conteúdo extra ao lado e erro
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SeletorQuantidade } from "@/components/form/SeletorQuantidade";

function Controlado({ inicial = 1, max = null as number | null, ...resto }: Partial<React.ComponentProps<typeof SeletorQuantidade>> & { inicial?: number }) {
    const [valor, setValor] = useState(inicial);
    return <SeletorQuantidade id="quantidade" rotulo="Quantidade" valor={valor} onChange={setValor} max={max} {...resto} />;
}

describe("SeletorQuantidade", () => {
    it("associa o rótulo ao input e nomeia os botões", () => {
        render(<Controlado />);

        expect(screen.getByLabelText("Quantidade")).toHaveValue("1");
        expect(screen.getByRole("button", { name: "Diminuir quantidade" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Aumentar quantidade" })).toBeInTheDocument();
    });

    it("aumenta e diminui pelos botões", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        await user.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
        await user.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
        expect(screen.getByLabelText("Quantidade")).toHaveValue("3");

        await user.click(screen.getByRole("button", { name: "Diminuir quantidade" }));
        expect(screen.getByLabelText("Quantidade")).toHaveValue("2");
    });

    it("desabilita o '-' no mínimo", () => {
        render(<Controlado />);

        expect(screen.getByRole("button", { name: "Diminuir quantidade" })).toBeDisabled();
    });

    it("desabilita o '+' no máximo", () => {
        render(<Controlado inicial={3} max={3} />);

        expect(screen.getByRole("button", { name: "Aumentar quantidade" })).toBeDisabled();
    });

    it("desabilita o '+' quando aumentarDesabilitado", () => {
        render(<Controlado aumentarDesabilitado />);

        expect(screen.getByRole("button", { name: "Aumentar quantidade" })).toBeDisabled();
    });

    it("desabilita tudo quando disabled", () => {
        render(<Controlado inicial={2} disabled />);

        expect(screen.getByLabelText("Quantidade")).toBeDisabled();
        expect(screen.getByRole("button", { name: "Diminuir quantidade" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Aumentar quantidade" })).toBeDisabled();
    });

    it("aceita só números ao digitar", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        const input = screen.getByLabelText("Quantidade");
        await user.tripleClick(input);
        await user.keyboard("4a");

        expect(input).toHaveValue("4");
    });

    it("volta ao mínimo quando o campo fica vazio", async () => {
        const user = userEvent.setup();
        render(<Controlado inicial={5} />);

        await user.clear(screen.getByLabelText("Quantidade"));

        expect(screen.getByLabelText("Quantidade")).toHaveValue("1");
    });

    it("limita ao máximo ao digitar um valor maior", async () => {
        const user = userEvent.setup();
        render(<Controlado max={3} />);

        const input = screen.getByLabelText("Quantidade");
        await user.tripleClick(input);
        await user.keyboard("9");

        expect(input).toHaveValue("3");
    });

    it("mostra o conteúdo extra e o erro", () => {
        render(
            <SeletorQuantidade rotulo="Quantidade" valor={1} onChange={() => {}} erro="Quantidade indisponível.">
                <span>2 disponíveis</span>
            </SeletorQuantidade>
        );

        expect(screen.getByText("2 disponíveis")).toBeInTheDocument();
        expect(screen.getByRole("alert")).toHaveTextContent("Quantidade indisponível.");
    });
});
