/**
 * Testes para src/components/base/MensagemErro.tsx:
 * - Anuncia a mensagem com role="alert"
 * - Estilo padrão vermelho e classes extras
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { MensagemErro } from "@/components/base/MensagemErro";

describe("MensagemErro", () => {
    it("anuncia a mensagem como alerta", () => {
        render(<MensagemErro>Não foi possível aprovar a reserva.</MensagemErro>);

        expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível aprovar a reserva.");
    });

    it("usa o fundo vermelho padrão", () => {
        render(<MensagemErro>Erro</MensagemErro>);

        expect(screen.getByRole("alert").className).toContain("bg-red-50");
    });

    it("mescla classes extras", () => {
        render(<MensagemErro className="m-4">Erro</MensagemErro>);

        expect(screen.getByRole("alert").className).toContain("m-4");
    });
});
