/**
 * Testes para src/components/form/CampoTextoLongo.tsx:
 * - Rótulo associado ao textarea e 3 linhas por padrão
 * - Digitação
 * - Erro: alert e aria-invalid
 */
import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CampoTextoLongo } from "@/components/form/CampoTextoLongo";

function Controlado() {
    const [motivo, setMotivo] = useState("");
    return <CampoTextoLongo id="motivo" rotulo="Motivo da recusa" value={motivo} onChange={(e) => setMotivo(e.target.value)} />;
}

describe("CampoTextoLongo", () => {
    it("associa o rótulo ao textarea com 3 linhas por padrão", () => {
        render(<Controlado />);

        const campo = screen.getByLabelText("Motivo da recusa");
        expect(campo.tagName).toBe("TEXTAREA");
        expect(campo).toHaveAttribute("rows", "3");
    });

    it("atualiza o valor ao digitar", async () => {
        const user = userEvent.setup();
        render(<Controlado />);

        await user.type(screen.getByLabelText("Motivo da recusa"), "Sala em manutenção");

        expect(screen.getByLabelText("Motivo da recusa")).toHaveValue("Sala em manutenção");
    });

    it("com erro mostra o alert e marca o campo como inválido", () => {
        render(<CampoTextoLongo id="motivo" rotulo="Motivo da recusa" erro="Informe o motivo." />);

        expect(screen.getByRole("alert")).toHaveTextContent("Informe o motivo.");
        expect(screen.getByLabelText("Motivo da recusa")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByLabelText("Motivo da recusa")).toHaveAttribute("aria-describedby", "motivo-erro");
    });
});
