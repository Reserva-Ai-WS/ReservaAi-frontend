/**
 * Testes para src/features/auth/AceiteTermos.tsx:
 * - Bolinha começa desmarcada sem os cookies de aceite
 * - Clicar na bolinha abre os Termos de Uso; ao aceitar, abre a Política de Privacidade
 * - Aceitar os dois grava os cookies e marca a bolinha
 * - Recusar não marca e apaga o aceite daquele documento
 * - Os links abrem cada documento diretamente
 */
import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
        open ? <div role="dialog">{children}</div> : null,
    DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children, ...props }: { children: React.ReactNode; className?: string }) =>
        <h2 {...props}>{children}</h2>,
    DialogDescription: ({ children, ...props }: { children: React.ReactNode; className?: string }) =>
        <p {...props}>{children}</p>,
}));

import { AceiteTermos } from "@/features/auth/AceiteTermos";
import { COOKIES_TERMOS, VERSAO_TERMOS, foiAceito, registrarAceite } from "@/features/auth/termos";

function bolinha() {
    return screen.getByRole("checkbox", { name: /Aceitar os Termos de Uso/ });
}

beforeEach(() => {
    jest.useFakeTimers();
    registrarAceite("uso", false);
    registrarAceite("privacidade", false);
});

afterEach(() => {
    jest.useRealTimers();
});

describe("AceiteTermos", () => {
    it("começa desmarcada sem os cookies de aceite", () => {
        render(<AceiteTermos />);

        expect(bolinha()).toHaveAttribute("aria-checked", "false");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("aceitando os dois pop-ups grava os cookies e marca a bolinha", async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<AceiteTermos />);

        await user.click(bolinha());
        expect(screen.getByRole("heading", { name: "Termos de Uso" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Aceito" }));
        expect(foiAceito("uso")).toBe(true);
        expect(bolinha()).toHaveAttribute("aria-checked", "false");

        act(() => { jest.advanceTimersByTime(600); });
        expect(screen.getByRole("heading", { name: "Política de Privacidade" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Aceito" }));

        expect(foiAceito("privacidade")).toBe(true);
        expect(document.cookie).toContain(`${COOKIES_TERMOS.uso}=${VERSAO_TERMOS}`);
        expect(document.cookie).toContain(`${COOKIES_TERMOS.privacidade}=${VERSAO_TERMOS}`);
        expect(bolinha()).toHaveAttribute("aria-checked", "true");
    });

    it("recusar fecha o pop-up sem marcar", async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<AceiteTermos />);

        await user.click(bolinha());
        await user.click(screen.getByRole("button", { name: "Recusar" }));
        act(() => { jest.advanceTimersByTime(600); });

        expect(foiAceito("uso")).toBe(false);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(bolinha()).toHaveAttribute("aria-checked", "false");
    });

    it("o link abre a Política de Privacidade diretamente", async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<AceiteTermos />);

        await user.click(screen.getByRole("button", { name: "Política de Privacidade" }));

        expect(screen.getByRole("heading", { name: "Política de Privacidade" })).toBeInTheDocument();
    });
});
