/**
 * Testes para src/features/dispositivos/ListaSelecaoDispositivos.tsx:
 * - Estados: carregando, erro com "Tentar novamente", lista vazia
 * - Lista com caixa de seleção, código e selo Disponível/Indisponível
 * - Marcar um, "Selecionar todos" e "Limpar seleção"
 * - Desabilitado e erro de validação
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListaSelecaoDispositivos } from "@/features/dispositivos/ListaSelecaoDispositivos";
import type { Device } from "@/features/dispositivos/types";

const DISPOSITIVOS: Device[] = [
    { id: "1", deviceCategory: "NOTEBOOK", serialNumber: "20001", available: true },
    { id: "2", deviceCategory: "NOTEBOOK", serialNumber: "20002", available: false },
];

function renderLista(props: Partial<React.ComponentProps<typeof ListaSelecaoDispositivos>> = {}) {
    const padrao: React.ComponentProps<typeof ListaSelecaoDispositivos> = {
        dispositivos: DISPOSITIVOS,
        selecionados: [],
        onAlternar: jest.fn(),
        onAlternarTodos: jest.fn(),
        rotuloTipo: "Notebook",
        carregando: false,
        erroCarregamento: null,
        onTentarNovamente: jest.fn(),
        mensagemVazia: "Nenhum dispositivo cadastrado nesse tipo.",
    };
    const merged = { ...padrao, ...props };
    render(<ListaSelecaoDispositivos {...merged} />);
    return merged;
}

describe("ListaSelecaoDispositivos — Estados", () => {
    it("mostra o carregamento e esconde a lista", () => {
        renderLista({ carregando: true });

        expect(screen.getByRole("status")).toHaveTextContent("Carregando dispositivos...");
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Selecionar todos" })).not.toBeInTheDocument();
    });

    it("mostra o erro e permite tentar novamente", async () => {
        const user = userEvent.setup();
        const props = renderLista({ erroCarregamento: "Catálogo indisponível." });

        expect(screen.getByRole("alert")).toHaveTextContent("Catálogo indisponível.");
        await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

        expect(props.onTentarNovamente).toHaveBeenCalledTimes(1);
    });

    it("mostra a mensagem quando a lista está vazia", () => {
        renderLista({ dispositivos: [], mensagemVazia: "Selecione o tipo de dispositivo para ver os códigos." });

        expect(screen.getByText("Selecione o tipo de dispositivo para ver os códigos.")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Selecionar todos" })).not.toBeInTheDocument();
    });
});

describe("ListaSelecaoDispositivos — Lista", () => {
    it("lista cada dispositivo com caixa de seleção e selo de status", () => {
        renderLista();

        expect(screen.getByRole("checkbox", { name: "20001 - Notebook" })).not.toBeChecked();
        expect(screen.getByTestId("status-20001")).toHaveTextContent("Disponível");
        expect(screen.getByTestId("status-20002")).toHaveTextContent("Indisponível");
    });

    it("marca os selecionados e avisa ao alternar um código", async () => {
        const user = userEvent.setup();
        const props = renderLista({ selecionados: ["20002"] });

        expect(screen.getByRole("checkbox", { name: "20002 - Notebook" })).toBeChecked();
        await user.click(screen.getByRole("checkbox", { name: "20001 - Notebook" }));

        expect(props.onAlternar).toHaveBeenCalledWith("20001");
    });

    it("mostra 'Selecionar todos' enquanto nem todos estão marcados", async () => {
        const user = userEvent.setup();
        const props = renderLista({ selecionados: ["20001"] });

        await user.click(screen.getByRole("button", { name: "Selecionar todos" }));

        expect(props.onAlternarTodos).toHaveBeenCalledTimes(1);
    });

    it("mostra 'Limpar seleção' quando todos estão marcados", () => {
        renderLista({ selecionados: ["20001", "20002"] });

        expect(screen.getByRole("button", { name: "Limpar seleção" })).toBeInTheDocument();
    });

    it("desabilita as caixas quando disabled e mostra o erro", () => {
        renderLista({ disabled: true, erro: "Selecione ao menos um dispositivo." });

        expect(screen.getByRole("checkbox", { name: "20001 - Notebook" })).toBeDisabled();
        expect(screen.getByRole("alert")).toHaveTextContent("Selecione ao menos um dispositivo.");
    });
});
