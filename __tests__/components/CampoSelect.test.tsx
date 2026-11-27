/**
 * Testes para src/components/form/CampoSelect.tsx:
 * - Rótulo associado ao select
 * - Placeholder padrão e personalizado como primeira opção desabilitada
 * - Opções a partir de { valor, rotulo }
 * - Seleção dispara onChange
 * - Placeholder em cinza enquanto vazio
 * - Erro: alert e aria-invalid
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CampoSelect } from "@/components/form/CampoSelect";

const OPCOES = [
    { valor: "TABLET", rotulo: "Tablet" },
    { valor: "NOTEBOOK", rotulo: "Notebook" },
];

function Controlado({ onEscolher = () => {} }: { onEscolher?: (v: string) => void }) {
    const [valor, setValor] = useState("");
    return (
        <CampoSelect
            id="tipo"
            rotulo="Tipo de dispositivo"
            opcoes={OPCOES}
            value={valor}
            onChange={(e) => { setValor(e.target.value); onEscolher(e.target.value); }}
        />
    );
}

describe("CampoSelect", () => {
    it("associa o rótulo ao select", () => {
        render(<Controlado />);

        expect(screen.getByLabelText("Tipo de dispositivo").tagName).toBe("SELECT");
    });

    it("mostra 'Selecione' como placeholder desabilitado por padrão", () => {
        render(<Controlado />);

        const placeholder = screen.getByRole("option", { name: "Selecione" });
        expect(placeholder).toBeDisabled();
        expect(placeholder).toHaveValue("");
    });

    it("aceita um placeholder personalizado", () => {
        render(<CampoSelect rotulo="Sala" opcoes={[]} value="" onChange={() => {}} placeholder="Carregando salas..." />);

        expect(screen.getByRole("option", { name: "Carregando salas..." })).toBeInTheDocument();
    });

    it("renderiza uma opção para cada item recebido", () => {
        render(<Controlado />);

        expect(screen.getByRole("option", { name: "Tablet" })).toHaveValue("TABLET");
        expect(screen.getByRole("option", { name: "Notebook" })).toHaveValue("NOTEBOOK");
    });

    it("dispara onChange com o valor escolhido", async () => {
        const user = userEvent.setup();
        const onEscolher = jest.fn();
        render(<Controlado onEscolher={onEscolher} />);

        await user.selectOptions(screen.getByLabelText("Tipo de dispositivo"), "NOTEBOOK");

        expect(onEscolher).toHaveBeenCalledWith("NOTEBOOK");
        expect(screen.getByLabelText("Tipo de dispositivo")).toHaveValue("NOTEBOOK");
    });

    it("mostra o texto em cinza só enquanto nada foi escolhido", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        const select = screen.getByLabelText("Tipo de dispositivo");
        const cinza = /(^| )text-slate-400( |$)/;
        expect(select.className).toMatch(cinza);

        await user.selectOptions(select, "TABLET");

        expect(select.className).not.toMatch(cinza);
    });

    it("com erro mostra o alert e marca o select como inválido", () => {
        render(<CampoSelect id="tipo" rotulo="Tipo" opcoes={OPCOES} value="" onChange={() => {}} erro="Selecione o tipo." />);

        expect(screen.getByRole("alert")).toHaveTextContent("Selecione o tipo.");
        expect(screen.getByLabelText("Tipo")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByLabelText("Tipo")).toHaveAttribute("aria-describedby", "tipo-erro");
    });
});
