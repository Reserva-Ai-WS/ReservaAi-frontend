/**
 * Testes para src/app/(public)/login/page.tsx:
 * - Título, texto de apoio e formulário de login
 * - Banner lateral feito em código (BannerLogin): celulares, logos WEG/SENAI e copyright
 */
import React from "react";
import { render, screen } from "@testing-library/react";

jest.mock("@/features/auth/LoginForm", () => ({
    LoginForm: () => <div data-testid="login-form" />,
}));

import LoginPage from "@/app/(public)/login/page";

describe("LoginPage", () => {
    it("mostra o título e o texto de apoio", () => {
        render(<LoginPage />);

        expect(
            screen.getByRole("heading", { name: "Bem-vindo ao Reserva Aí!" })
        ).toBeInTheDocument();
        expect(
            screen.getByText(/Acesse sua conta para reservar espaços e equipamentos\./)
        ).toBeInTheDocument();
    });

    it("renderiza o formulário de login", () => {
        render(<LoginPage />);

        expect(screen.getByTestId("login-form")).toBeInTheDocument();
    });

    it("mostra o banner com as logos e o copyright", () => {
        render(<LoginPage />);

        const banner = screen.getByRole("region", { name: "Reserva Aí: WEG e SENAI" });
        expect(banner).toBeInTheDocument();
        expect(screen.getByAltText("WEG e SENAI").getAttribute("src")).toMatch(/^data:image\/png;base64,/);
        expect(screen.getByText(/Copyright ©2026 CentroWEG/)).toBeInTheDocument();
    });
});
