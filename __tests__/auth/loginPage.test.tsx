/**
 * Testes para src/app/(public)/login/page.tsx:
 * - Título, texto de apoio e formulário de login
 * - Banner lateral com a imagem e dimensões configuradas
 */
import React from "react";
import { render, screen } from "@testing-library/react";

const mockImage = jest.fn();

jest.mock("next/image", () => ({
    __esModule: true,
    default: (props: { alt: string; src: string }) => {
        mockImage(props);
        return <div data-testid="banner" />;
    },
}));

jest.mock("@/features/auth/LoginForm", () => ({
    LoginForm: () => <div data-testid="login-form" />,
}));

import LoginPage from "@/app/(public)/login/page";

beforeEach(() => {
    jest.clearAllMocks();
});

describe("LoginPage", () => {
    it("mostra o título e o texto de apoio", () => {
        render(<LoginPage />);

        expect(
            screen.getByRole("heading", { name: "Bem-vindo ao Reserva Aí!" })
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                "Acesse sua conta para reservar espaços e equipamentos."
            )
        ).toBeInTheDocument();
    });

    it("renderiza o formulário de login", () => {
        render(<LoginPage />);

        expect(screen.getByTestId("login-form")).toBeInTheDocument();
    });

    it("carrega o banner lateral com as dimensões corretas", () => {
        render(<LoginPage />);

        expect(mockImage).toHaveBeenCalledWith(
            expect.objectContaining({
                src: "/images/login-banner.png",
                alt: "",
                width: 1104,
                height: 1080,
            })
        );
    });
});
