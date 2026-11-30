/**
 * Testes para src/components/base/CaixaStatus.tsx:
 * - info: só o texto, sem papel de anúncio
 * - carregando: role="status"
 * - erro: role="alert" e ação (ex.: Tentar novamente)
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { CaixaStatus } from "@/components/base/CaixaStatus";

describe("CaixaStatus", () => {
    it("na variante info mostra o texto sem anunciar", () => {
        render(<CaixaStatus>Selecione o tipo de dispositivo para ver os códigos.</CaixaStatus>);

        expect(screen.getByText("Selecione o tipo de dispositivo para ver os códigos.")).toBeInTheDocument();
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("na variante carregando anuncia como status", () => {
        render(<CaixaStatus variante="carregando">Carregando dispositivos...</CaixaStatus>);

        expect(screen.getByRole("status")).toHaveTextContent("Carregando dispositivos...");
    });

    it("na variante erro anuncia como alerta e mostra a ação", () => {
        render(
            <CaixaStatus variante="erro" acao={<button type="button">Tentar novamente</button>}>
                Catálogo indisponível.
            </CaixaStatus>
        );

        expect(screen.getByRole("alert")).toHaveTextContent("Catálogo indisponível.");
        expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
    });
});
