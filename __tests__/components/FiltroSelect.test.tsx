/**
 * Testes para src/components/form/FiltroSelect.tsx:
 * - Select nomeado pelo rótulo
 * - Opções renderizadas
 * - onChange com o valor escolhido
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalendarDays } from "lucide-react";
import { FiltroSelect, type OpcaoFiltro } from "@/components/form/FiltroSelect";

type Periodo = "TODOS" | "HOJE";

const OPCOES: OpcaoFiltro<Periodo>[] = [
    { valor: "TODOS", rotulo: "Período" },
    { valor: "HOJE", rotulo: "Hoje" },
];

function Controlado({ onChange }: { onChange: (v: Periodo) => void }) {
    const [valor, setValor] = useState<Periodo>("TODOS");
    return (
        <FiltroSelect
            rotulo="Filtrar por período"
            icone={CalendarDays}
            opcoes={OPCOES}
            valor={valor}
            onChange={(v) => { setValor(v); onChange(v); }}
        />
    );
}

describe("FiltroSelect", () => {
    it("renderiza o select com as opções", () => {
        render(<Controlado onChange={jest.fn()} />);

        const select = screen.getByLabelText("Filtrar por período");
        expect(select).toHaveValue("TODOS");
        expect(screen.getAllByRole("option")).toHaveLength(2);
    });

    it("avisa a troca de valor", async () => {
        const user = userEvent.setup();
        const onChange = jest.fn();
        render(<Controlado onChange={onChange} />);

        await user.selectOptions(screen.getByLabelText("Filtrar por período"), "HOJE");

        expect(onChange).toHaveBeenCalledWith("HOJE");
        expect(screen.getByLabelText("Filtrar por período")).toHaveValue("HOJE");
    });
});
