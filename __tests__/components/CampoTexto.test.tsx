/**
 * Testes para src/components/form/CampoTexto.tsx:
 * - Rótulo associado ao input (id informado ou gerado)
 * - Placeholder, valor e digitação
 * - Erro: alert, aria-invalid e aria-describedby; dica sem erro
 * - Tamanhos e atributos repassados (type, disabled, maxLength)
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CampoTexto } from "@/components/form/CampoTexto";
import { TAMANHOS_CAMPO } from "@/components/form/Campo";

function Controlado() {
    const [valor, setValor] = useState("");
    return <CampoTexto id="nome" rotulo="Nome" value={valor} onChange={(e) => setValor(e.target.value)} />;
}

describe("CampoTexto", () => {
    it("associa o rótulo ao input pelo id informado", () => {
        render(<CampoTexto id="sala" rotulo="Sala" placeholder="Ex.: Sala de Conectividade" />);

        const input = screen.getByLabelText("Sala");
        expect(input).toHaveAttribute("id", "sala");
        expect(input).toHaveAttribute("placeholder", "Ex.: Sala de Conectividade");
    });

    it("gera um id quando não é informado e mantém o rótulo associado", () => {
        render(<CampoTexto rotulo="Capacidade" />);

        const input = screen.getByLabelText("Capacidade");
        expect(input.id).not.toBe("");
    });

    it("atualiza o valor ao digitar", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        await user.type(screen.getByLabelText("Nome"), "Maria");

        expect(screen.getByLabelText("Nome")).toHaveValue("Maria");
    });

    it("sem erro: aria-invalid falso e sem alert", () => {
        render(<CampoTexto id="email" rotulo="E-mail" dica="Use o e-mail corporativo." />);

        const input = screen.getByLabelText("E-mail");
        expect(input).toHaveAttribute("aria-invalid", "false");
        expect(input).not.toHaveAttribute("aria-describedby");
        expect(screen.getByText("Use o e-mail corporativo.")).toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("com erro: mostra o alert e liga o input a ele", () => {
        render(<CampoTexto id="email" rotulo="E-mail" erro="Informe o e-mail." dica="Use o e-mail corporativo." />);

        const input = screen.getByLabelText("E-mail");
        expect(screen.getByRole("alert")).toHaveTextContent("Informe o e-mail.");
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAttribute("aria-describedby", "email-erro");
        expect(input.className).toContain("border-red-600");
        expect(screen.queryByText("Use o e-mail corporativo.")).not.toBeInTheDocument();
    });

    it("usa o tamanho médio por padrão", () => {
        render(<CampoTexto rotulo="Nome" />);

        expect(screen.getByLabelText("Nome").className).toContain("h-12");
    });

    it.each(Object.keys(TAMANHOS_CAMPO) as (keyof typeof TAMANHOS_CAMPO)[])("aplica o tamanho %s", (tamanho) => {
        render(<CampoTexto rotulo="Nome" tamanho={tamanho} />);

        expect(screen.getByLabelText("Nome").className).toContain(TAMANHOS_CAMPO[tamanho].split(" ")[0]);
    });

    it("repassa type, disabled e maxLength ao input", () => {
        render(<CampoTexto rotulo="Data" type="date" disabled maxLength={10} />);

        const input = screen.getByLabelText("Data");
        expect(input).toHaveAttribute("type", "date");
        expect(input).toBeDisabled();
        expect(input).toHaveAttribute("maxLength", "10");
    });
});
