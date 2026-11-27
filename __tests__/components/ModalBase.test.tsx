/**
 * Testes para src/components/modal/ModalBase.tsx:
 * - Abre/fecha conforme a prop aberto
 * - Título, subtítulo opcional e conteúdo
 * - Botão de fechar e pedido de fechamento do Dialog (ESC/clique fora) chamam onFechar
 * - bloqueado: desabilita o X e ignora pedidos de fechamento
 * - onSubmit: o corpo vira um <form> que envia
 * - Tamanhos aplicam os estilos de título
 */
import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModalBase, ESTILOS_MODAL } from "@/components/modal/ModalBase";

let capturedOnOpenChange: ((open: boolean) => void) | undefined;

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, onOpenChange, children }: {
        open: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode;
    }) => {
        capturedOnOpenChange = onOpenChange;
        return open ? <div role="dialog">{children}</div> : null;
    },
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children, ...props }: { children: React.ReactNode; className?: string }) =>
        <h2 {...props}>{children}</h2>,
    DialogDescription: ({ children, ...props }: { children: React.ReactNode; className?: string }) =>
        <p {...props}>{children}</p>,
}));

beforeEach(() => {
    capturedOnOpenChange = undefined;
});

describe("ModalBase", () => {
    it("não renderiza nada quando fechado", () => {
        render(<ModalBase aberto={false} onFechar={jest.fn()} titulo="Cadastrar sala" />);

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("renderiza título, subtítulo e conteúdo quando aberto", () => {
        render(
            <ModalBase aberto onFechar={jest.fn()} titulo="Cadastrar sala" subtitulo="WEG - Salas">
                <p>Conteúdo do formulário</p>
            </ModalBase>
        );

        expect(screen.getByRole("heading", { name: "Cadastrar sala" })).toBeInTheDocument();
        expect(screen.getByText("WEG - Salas")).toBeInTheDocument();
        expect(screen.getByText("Conteúdo do formulário")).toBeInTheDocument();
    });

    it("não renderiza o subtítulo quando não informado", () => {
        const { container } = render(<ModalBase aberto onFechar={jest.fn()} titulo="Reservas do Dia" />);

        expect(container.querySelectorAll("p")).toHaveLength(0);
    });

    it("chama onFechar ao clicar no botão de fechar", async () => {
        const user = userEvent.setup();
        const onFechar = jest.fn();
        render(<ModalBase aberto onFechar={onFechar} titulo="Cadastrar sala" />);

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onFechar).toHaveBeenCalledTimes(1);
    });

    it("chama onFechar quando o Dialog pede para fechar (ESC ou clique fora)", () => {
        const onFechar = jest.fn();
        render(<ModalBase aberto onFechar={onFechar} titulo="Cadastrar sala" />);

        act(() => capturedOnOpenChange?.(false));

        expect(onFechar).toHaveBeenCalledTimes(1);
    });

    it("quando bloqueado desabilita o X e ignora pedidos de fechamento", () => {
        const onFechar = jest.fn();
        render(<ModalBase aberto onFechar={onFechar} titulo="Cadastrar sala" bloqueado />);

        expect(screen.getByRole("button", { name: "Fechar formulário" })).toBeDisabled();

        act(() => capturedOnOpenChange?.(false));

        expect(onFechar).not.toHaveBeenCalled();
    });

    it("sem onSubmit o corpo não é um formulário", () => {
        const { container } = render(<ModalBase aberto onFechar={jest.fn()} titulo="Detalhes da reserva" />);

        expect(container.querySelector("form")).not.toBeInTheDocument();
    });

    it("com onSubmit o corpo vira um formulário que envia", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        const { container } = render(
            <ModalBase aberto onFechar={jest.fn()} titulo="Cadastrar sala" onSubmit={onSubmit} noValidate>
                <button type="submit">Salvar</button>
            </ModalBase>
        );

        expect(container.querySelector("form")).toHaveAttribute("novalidate");

        await user.click(screen.getByRole("button", { name: "Salvar" }));

        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it("o botão de fechar não envia o formulário", async () => {
        const user = userEvent.setup();
        const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
        render(<ModalBase aberto onFechar={jest.fn()} titulo="Cadastrar sala" onSubmit={onSubmit} />);

        await user.click(screen.getByRole("button", { name: "Fechar formulário" }));

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it.each(Object.keys(ESTILOS_MODAL) as (keyof typeof ESTILOS_MODAL)[])("aplica o estilo de título do tamanho %s", (tamanho) => {
        render(<ModalBase aberto onFechar={jest.fn()} titulo="Título" tamanho={tamanho} />);

        const primeiraClasse = ESTILOS_MODAL[tamanho].titulo.split(" ")[0];
        expect(screen.getByRole("heading", { name: "Título" }).className).toContain(primeiraClasse);
    });
});
