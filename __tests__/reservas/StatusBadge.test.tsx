/**
 * Testes para src/features/reservas/StatusBadge.tsx:
 * - Rótulo e classe de cada status vindo de STATUS_INFO
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "@/features/reservas/StatusBadge";
import type { StatusReserva } from "@/features/reservas/types";
import { STATUS_INFO } from "@/features/reservas/utils";

const STATUS: StatusReserva[] = ["PENDENTE", "APROVADA", "RECUSADA", "CANCELADA"];

describe("StatusBadge", () => {
    it.each(STATUS)("renderiza o rótulo do status %s", (status) => {
        render(<StatusBadge status={status} />);

        expect(screen.getByText(STATUS_INFO[status].label)).toBeInTheDocument();
    });

    it.each(STATUS)("aplica a classe visual do status %s", (status) => {
        render(<StatusBadge status={status} />);

        const badge = screen.getByText(STATUS_INFO[status].label);
        expect(badge.className).toContain(STATUS_INFO[status].classe);
    });

    it("usa as cores esperadas para cada status", () => {
        expect(STATUS_INFO.PENDENTE.classe).toContain("amber");
        expect(STATUS_INFO.APROVADA.classe).toContain("emerald");
        expect(STATUS_INFO.RECUSADA.classe).toContain("red");
        expect(STATUS_INFO.CANCELADA.classe).toContain("slate");
    });
});
