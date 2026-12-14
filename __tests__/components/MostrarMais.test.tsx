/**
 * Testes para src/components/MostrarMais.tsx:
 * - Contador "Mostrando X de Y" com singular e plural
 * - Botão com a quantidade que ainda falta (no máximo o passo) e some no fim da lista
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MostrarMais } from "@/components/MostrarMais";

describe("MostrarMais", () => {
    it("não mostra nada com a lista vazia", () => {
        const { container } = render(<MostrarMais mostrando={0} total={0} onMostrarMais={() => {}} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("mostra o contador e o botão com o próximo bloco", () => {
        render(<MostrarMais mostrando={10} total={32} onMostrarMais={() => {}} unidade={["reserva", "reservas"]} />);

        expect(screen.getByText("Mostrando 10 de 32 reservas")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Mostrar mais (10)" })).toBeInTheDocument();
    });

    it("mostra só o que falta quando restam menos que o passo", () => {
        render(<MostrarMais mostrando={10} total={13} onMostrarMais={() => {}} />);

        expect(screen.getByRole("button", { name: "Mostrar mais (3)" })).toBeInTheDocument();
    });

    it("esconde o botão quando tudo já aparece e usa o singular", () => {
        render(<MostrarMais mostrando={1} total={1} onMostrarMais={() => {}} unidade={["usuário", "usuários"]} />);

        expect(screen.getByText("Mostrando 1 de 1 usuário")).toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("chama onMostrarMais ao clicar", async () => {
        const user = userEvent.setup();
        const onMostrarMais = jest.fn();
        render(<MostrarMais mostrando={10} total={20} onMostrarMais={onMostrarMais} />);

        await user.click(screen.getByRole("button", { name: /Mostrar mais/ }));

        expect(onMostrarMais).toHaveBeenCalledTimes(1);
    });
});
