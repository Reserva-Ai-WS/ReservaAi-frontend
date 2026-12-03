/**
 * Testes para src/components/form/CampoSenha.tsx:
 * - Começa oculto (type=password)
 * - Botão de olho alterna mostrar/ocultar e troca o rótulo acessível
 * - O botão de olho não envia o formulário
 * - Erro: alert e aria-invalid
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CampoSenha } from "@/components/form/CampoSenha";

describe("CampoSenha", () => {
    it("começa com a senha oculta", () => {
        render(<CampoSenha id="senha" rotulo="Senha:" placeholder="Digite aqui..." />);

        const input = screen.getByLabelText("Senha:");
        expect(input).toHaveAttribute("type", "password");
        expect(input).toHaveAttribute("placeholder", "Digite aqui...");
    });

    it("mostra e oculta a senha pelo botão de olho", async () => {
        const user = userEvent.setup();
        render(<CampoSenha id="senha" rotulo="Senha:" />);

        await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
        expect(screen.getByLabelText("Senha:")).toHaveAttribute("type", "text");

        await user.click(screen.getByRole("button", { name: "Ocultar senha" }));
        expect(screen.getByLabelText("Senha:")).toHaveAttribute("type", "password");
    });

    it("o botão de olho não envia o formulário", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<form onSubmit={onSubmit}><CampoSenha id="senha" rotulo="Senha:" /></form>);

        await user.click(screen.getByRole("button", { name: "Mostrar senha" }));

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("cada campo controla a própria visibilidade", async () => {
        const user = userEvent.setup();
        render(
            <>
                <CampoSenha id="nova" rotulo="Nova Senha:" />
                <CampoSenha id="repita" rotulo="Repita a Senha:" />
            </>
        );

        await user.click(screen.getAllByRole("button", { name: "Mostrar senha" })[0]);

        expect(screen.getByLabelText("Nova Senha:")).toHaveAttribute("type", "text");
        expect(screen.getByLabelText("Repita a Senha:")).toHaveAttribute("type", "password");
    });

    it("com erro mostra o alert e marca o campo como inválido", () => {
        render(<CampoSenha id="senha" rotulo="Senha:" erro="Informe a nova senha." />);

        expect(screen.getByRole("alert")).toHaveTextContent("Informe a nova senha.");
        expect(screen.getByLabelText("Senha:")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByLabelText("Senha:")).toHaveAttribute("aria-describedby", "senha-erro");
    });
});
