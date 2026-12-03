/**
 * Testes para src/components/card/IconeRecurso.tsx:
 * - Um ícone diferente para cada tipo de reserva
 * - Escondido dos leitores de tela
 * - Variantes (escuro/claro) e tamanhos
 */
import React from "react";
import { render } from "@testing-library/react";
import { IconeRecurso, ICONES_RECURSO, TAMANHOS_ICONE, VARIANTES_ICONE } from "@/components/card/IconeRecurso";
import type { TipoReserva } from "@/features/reservas/types";

const TIPOS = Object.keys(ICONES_RECURSO) as TipoReserva[];

describe("IconeRecurso", () => {
    it("tem um ícone para cada tipo de reserva", () => {
        expect(TIPOS.sort()).toEqual(["HEADPHONE", "NOTEBOOK", "SALA", "TABLET"]);
    });

    it("usa ícones diferentes para cada tipo", () => {
        const icones = new Set(TIPOS.map((tipo) => ICONES_RECURSO[tipo]));

        expect(icones.size).toBe(TIPOS.length);
    });

    it.each(TIPOS)("renderiza o ícone do tipo %s", (tipo) => {
        const { container } = render(<IconeRecurso tipo={tipo} />);

        const caixa = container.firstChild as HTMLElement;
        expect(caixa).toHaveAttribute("data-tipo", tipo);
        expect(caixa.querySelector("svg")).toBeInTheDocument();
    });

    it("fica escondido dos leitores de tela", () => {
        const { container } = render(<IconeRecurso tipo="SALA" />);

        expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    });

    it("usa a variante escura e o tamanho grande por padrão", () => {
        const { container } = render(<IconeRecurso tipo="SALA" />);

        const classes = (container.firstChild as HTMLElement).className;
        expect(classes).toContain("bg-[#00064F]");
        expect(classes).toContain("size-14");
    });

    it.each(Object.keys(VARIANTES_ICONE) as (keyof typeof VARIANTES_ICONE)[])("aplica a variante %s", (variante) => {
        const { container } = render(<IconeRecurso tipo="TABLET" variante={variante} />);

        const fundo = VARIANTES_ICONE[variante].split(" ").find((c) => c.startsWith("bg-"))!;
        expect((container.firstChild as HTMLElement).className).toContain(fundo);
    });

    it.each(Object.keys(TAMANHOS_ICONE) as (keyof typeof TAMANHOS_ICONE)[])("aplica o tamanho %s", (tamanho) => {
        const { container } = render(<IconeRecurso tipo="NOTEBOOK" tamanho={tamanho} />);

        expect((container.firstChild as HTMLElement).className).toContain(TAMANHOS_ICONE[tamanho].caixa);
    });
});
