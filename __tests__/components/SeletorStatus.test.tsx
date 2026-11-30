/**
 * Testes para src/components/form/SeletorStatus.tsx:
 * - Grupo nomeado pelo rótulo, com Disponível e Indisponível
 * - Nenhum ativo no início; aria-pressed e ícone de check na escolha
 * - onChange com true/false
 * - Rótulos personalizados, desabilitado e erro
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SeletorStatus } from "@/components/form/SeletorStatus";

function Controlado({ onEscolher = () => {} }: { onEscolher?: (v: boolean) => void }) {
    const [valor, setValor] = useState<boolean | null>(null);
    return <SeletorStatus valor={valor} onChange={(v) => { setValor(v); onEscolher(v); }} />;
}

describe("SeletorStatus", () => {
    it("renderiza o grupo nomeado com as duas opções", () => {
        render(<Controlado />);

        const grupo = screen.getByRole("group", { name: "Status" });
        expect(grupo).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Disponível" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeInTheDocument();
    });

    it("começa sem nenhuma opção ativa", () => {
        render(<Controlado />);

        expect(screen.getByRole("button", { name: "Disponível" })).toHaveAttribute("aria-pressed", "false");
        expect(screen.getByRole("button", { name: "Indisponível" })).toHaveAttribute("aria-pressed", "false");
    });

    it("marca a escolha e avisa com true ou false", async () => {
        const user = userEvent.setup();
        const onEscolher = jest.fn();
        render(<Controlado onEscolher={onEscolher} />);

        await user.click(screen.getByRole("button", { name: "Indisponível" }));
        expect(onEscolher).toHaveBeenLastCalledWith(false);
        expect(screen.getByRole("button", { name: "Indisponível" })).toHaveAttribute("aria-pressed", "true");

        await user.click(screen.getByRole("button", { name: "Disponível" }));
        expect(onEscolher).toHaveBeenLastCalledWith(true);
        expect(screen.getByRole("button", { name: "Disponível" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: "Indisponível" })).toHaveAttribute("aria-pressed", "false");
    });

    it("aceita rótulos personalizados", () => {
        render(<SeletorStatus valor={null} onChange={() => {}} rotulo="Situação" rotuloIndisponivel="Manutenção" />);

        expect(screen.getByRole("group", { name: "Situação" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Manutenção" })).toBeInTheDocument();
    });

    it("desabilita as opções e mostra o erro", () => {
        render(<SeletorStatus valor={null} onChange={() => {}} disabled erro="Selecione o status." />);

        expect(screen.getByRole("button", { name: "Disponível" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Indisponível" })).toBeDisabled();
        expect(screen.getByRole("alert")).toHaveTextContent("Selecione o status.");
    });
});
