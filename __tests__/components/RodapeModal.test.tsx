/**
 * Testes para src/components/modal/RodapeModal.tsx:
 * - Textos padrão e personalizados
 * - Cancelar chama onCancelar
 * - Sem onConfirmar o botão principal envia o formulário; com onConfirmar, chama a função
 * - Carregando: Cancelar desabilitado e texto de carregamento no principal
 * - confirmarDesabilitado e variante perigo
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RodapeModal } from "@/components/modal/RodapeModal";

describe("RodapeModal", () => {
    it("usa 'Cancelar' como texto padrão do botão secundário", () => {
        render(<RodapeModal textoConfirmar="Salvar alterações" onCancelar={jest.fn()} />);

        expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeInTheDocument();
    });

    it("aceita um texto personalizado para o botão secundário", () => {
        render(<RodapeModal textoCancelar="Voltar" textoConfirmar="Cancelar reserva" onCancelar={jest.fn()} />);

        expect(screen.getByRole("button", { name: "Voltar" })).toBeInTheDocument();
    });

    it("chama onCancelar ao clicar no botão secundário", async () => {
        const user = userEvent.setup();
        const onCancelar = jest.fn();
        render(<RodapeModal textoConfirmar="Salvar" onCancelar={onCancelar} />);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(onCancelar).toHaveBeenCalledTimes(1);
    });

    it("sem onConfirmar o botão principal envia o formulário", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<form onSubmit={onSubmit}><RodapeModal textoConfirmar="Salvar" onCancelar={jest.fn()} /></form>);

        const principal = screen.getByRole("button", { name: "Salvar" });
        expect(principal).toHaveAttribute("type", "submit");

        await user.click(principal);

        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it("o botão Cancelar não envia o formulário", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<form onSubmit={onSubmit}><RodapeModal textoConfirmar="Salvar" onCancelar={jest.fn()} /></form>);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("com onConfirmar o botão principal chama a função e não envia o formulário", async () => {
        const user = userEvent.setup();
        const onConfirmar = jest.fn();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <RodapeModal textoConfirmar="Aprovar" onConfirmar={onConfirmar} onCancelar={jest.fn()} />
            </form>
        );

        await user.click(screen.getByRole("button", { name: "Aprovar" }));

        expect(onConfirmar).toHaveBeenCalledTimes(1);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("durante o carregamento desabilita Cancelar e mostra o texto de carregamento", () => {
        render(
            <RodapeModal textoConfirmar="Aprovar" onCancelar={jest.fn()} carregando textoCarregando="Aprovando..." />
        );

        expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
        const principal = screen.getByRole("button", { name: "Aprovando..." });
        expect(principal).toBeDisabled();
        expect(principal).toHaveAttribute("aria-busy", "true");
    });

    it("desabilita só o botão principal com confirmarDesabilitado", () => {
        render(<RodapeModal textoConfirmar="Remover" onCancelar={jest.fn()} confirmarDesabilitado />);

        expect(screen.getByRole("button", { name: "Remover" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled();
    });

    it("aplica a variante perigo no botão principal", () => {
        render(<RodapeModal textoConfirmar="Recusar" onCancelar={jest.fn()} varianteConfirmar="perigo" />);

        expect(screen.getByRole("button", { name: "Recusar" }).className).toContain("bg-red-600");
    });

    it("usa a altura grande nos dois botões quando tamanho='grande'", () => {
        render(<RodapeModal textoConfirmar="Salvar" onCancelar={jest.fn()} tamanho="grande" />);

        expect(screen.getByRole("button", { name: "Cancelar" }).className).toContain("h-[55px]");
        expect(screen.getByRole("button", { name: "Salvar" }).className).toContain("h-[55px]");
    });
});
