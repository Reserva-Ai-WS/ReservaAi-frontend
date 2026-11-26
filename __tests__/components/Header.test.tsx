/**
 * Testes para src/components/layout/Header.tsx:
 * - Logo, links visíveis por perfil e link da página atual oculto
 * - Logout chama a API e redireciona apenas quando a resposta é ok
 */
import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockPush = jest.fn();
const mockRefresh = jest.fn();
let mockPathname = "/qualquer";

jest.mock("next/navigation", () => ({
    usePathname: () => mockPathname,
    useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

jest.mock("next/link", () => ({
    __esModule: true,
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

import { Header } from "@/components/layout/Header";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

function resposta(ok: boolean) {
    return { ok, status: ok ? 200 : 500 };
}

function links() {
    return within(screen.getByRole("navigation")).queryAllByRole("link");
}

beforeEach(() => {
    jest.clearAllMocks();
    mockPathname = "/qualquer";
    mockFetch.mockResolvedValue(resposta(true));
});

// ===========================================================================
// 1. LINKS POR PERFIL
// ===========================================================================
describe("Header — Links por perfil", () => {
    it("mostra a logo apontando para a home", () => {
        render(<Header role="WEG" />);

        const logo = screen.getByRole("link", { name: /Reserva Aí!/ });
        expect(logo).toHaveAttribute("href", "/");
        expect(screen.getByAltText("Logo Reserva Aí")).toHaveAttribute(
            "src",
            "/images/logo-light.png"
        );
    });

    it.each(["WEG", "MANAGEMENT"] as const)(
        "mostra os três links para %s",
        (role) => {
            render(<Header role={role} />);

            expect(links().map((l) => l.textContent)).toEqual([
                "Minhas Reservas",
                "Calendário Reservas",
                "Gerenciar Reservas",
                "Perguntas Frequentes",
            ]);
        }
    );

    it("não mostra Gerenciar Reservas para SENAI", () => {
        render(<Header role="SENAI" />);

        expect(links().map((l) => l.textContent)).toEqual([
            "Minhas Reservas",
            "Calendário Reservas",
            "Perguntas Frequentes",
        ]);
    });

    it("não mostra nenhum link de navegação para ADMIN", () => {
        render(<Header role="ADMIN" />);

        expect(links()).toHaveLength(0);
    });

    it("esconde o link da página atual", () => {
        mockPathname = "/minhas-reservas";
        render(<Header role="WEG" />);

        expect(links().map((l) => l.textContent)).toEqual([
            "Calendário Reservas",
            "Gerenciar Reservas",
            "Perguntas Frequentes",
        ]);
    });

    it("esconde o calendário quando ele é a página atual", () => {
        mockPathname = "/";
        render(<Header role="WEG" />);

        expect(links().map((l) => l.textContent)).toEqual([
            "Minhas Reservas",
            "Gerenciar Reservas",
            "Perguntas Frequentes",
        ]);
    });
});

// ===========================================================================
// 2. LOGOUT
// ===========================================================================
describe("Header — Logout", () => {
    it("chama a API e redireciona ao sair com sucesso", async () => {
        const user = userEvent.setup();
        render(<Header role="WEG" />);

        await user.click(screen.getByRole("button", { name: /Logout/ }));

        expect(mockFetch).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
        await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/login"));
        expect(mockRefresh).toHaveBeenCalledTimes(1);
    });

    it("não redireciona quando o logout falha", async () => {
        const user = userEvent.setup();
        mockFetch.mockResolvedValue(resposta(false));
        render(<Header role="WEG" />);

        await user.click(screen.getByRole("button", { name: /Logout/ }));

        await waitFor(() => expect(mockFetch).toHaveBeenCalled());
        expect(mockPush).not.toHaveBeenCalled();
        expect(mockRefresh).not.toHaveBeenCalled();
    });
});
