/**
 * Testes para src/app/(app)/usuarios/page.tsx:
 * - Redireciona para a home quando o cookie de perfil não é ADMIN
 * - Lê a sessão do JWT (e-mail) para montar o usuário logado
 * - Busca os usuários em /usuarios e entrega à UsuariosLista
 * - Em erro HTTP ou falha de conexão, entrega a lista vazia com a mensagem
 * - Token ausente ou inválido resulta em e-mail vazio na sessão
 */
import React from "react";
import { render, screen } from "@testing-library/react";

const mockCookies = jest.fn();
const mockRedirect = jest.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
});
const mockApiFetch = jest.fn();
const mockLista = jest.fn();

jest.mock("next/headers", () => ({
    cookies: (...args: unknown[]) => mockCookies(...args),
}));

jest.mock("next/navigation", () => ({
    redirect: (url: string) => mockRedirect(url),
}));

jest.mock("@/lib/api", () => ({
    apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

jest.mock("@/features/usuarios/UsuariosLista", () => ({
    UsuariosLista: (props: Record<string, unknown>) => {
        mockLista(props);
        return <div data-testid="lista" />;
    },
}));

import UsuariosPage from "@/app/(app)/usuarios/page";

function comCookies(mapa: Record<string, string>) {
    mockCookies.mockResolvedValue({
        get: (nome: string) => (mapa[nome] ? { value: mapa[nome] } : undefined),
    });
}

function token(payload: Record<string, unknown>) {
    const parte = (o: Record<string, unknown>) =>
        Buffer.from(JSON.stringify(o)).toString("base64url");
    return `${parte({ alg: "none" })}.${parte(payload)}.assinatura`;
}

const usuarios = [
    {
        id: "u1",
        registration: "12345",
        name: "Admin",
        email: "admin@weg.com",
        role: "ADMIN",
        createdAt: "2026-01-10T12:00:00.000Z",
    },
];

function respostaUsuarios(lista: unknown) {
    return { ok: true, status: 200, json: async () => lista };
}

function propsDaLista() {
    return mockLista.mock.calls[0][0] as Record<string, unknown>;
}

beforeEach(() => {
    jest.clearAllMocks();
    mockApiFetch.mockResolvedValue(respostaUsuarios(usuarios));
});

// ===========================================================================
// 1. CONTROLE DE ACESSO
// ===========================================================================
describe("UsuariosPage — Acesso", () => {
    it("redireciona quando o perfil não é ADMIN", async () => {
        comCookies({ role: "WEG", token: token({ sub: "maria@weg.com", role: "WEG" }) });

        await expect(UsuariosPage()).rejects.toThrow("NEXT_REDIRECT");

        expect(mockRedirect).toHaveBeenCalledWith("/");
        expect(mockLista).not.toHaveBeenCalled();
    });

    it("redireciona quando não há cookie de perfil", async () => {
        comCookies({ token: token({ sub: "maria@weg.com", role: "WEG" }) });

        await expect(UsuariosPage()).rejects.toThrow("NEXT_REDIRECT");

        expect(mockRedirect).toHaveBeenCalledWith("/");
    });
});

// ===========================================================================
// 2. CARREGAMENTO
// ===========================================================================
describe("UsuariosPage — Carregamento", () => {
    it("busca /usuarios e entrega a lista com a sessão", async () => {
        comCookies({
            role: "ADMIN",
            token: token({ sub: "admin@weg.com", role: "ADMIN" }),
        });

        render(await UsuariosPage());

        expect(mockApiFetch).toHaveBeenCalledWith("/usuarios");
        expect(screen.getByTestId("lista")).toBeInTheDocument();
        expect(propsDaLista()).toEqual({
            usuarios,
            erro: null,
            logado: { email: "admin@weg.com", role: "ADMIN" },
        });
    });

    it("entrega erro e lista vazia quando o backend responde falha", async () => {
        comCookies({
            role: "ADMIN",
            token: token({ sub: "admin@weg.com", role: "ADMIN" }),
        });
        mockApiFetch.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });

        render(await UsuariosPage());

        expect(propsDaLista()).toEqual({
            usuarios: [],
            erro: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
            logado: { email: "admin@weg.com", role: "ADMIN" },
        });
    });

    it("entrega erro e lista vazia quando a conexão falha", async () => {
        comCookies({
            role: "ADMIN",
            token: token({ sub: "admin@weg.com", role: "ADMIN" }),
        });
        mockApiFetch.mockRejectedValue(new TypeError("Failed to fetch"));

        render(await UsuariosPage());

        expect(propsDaLista()).toEqual({
            usuarios: [],
            erro: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
            logado: { email: "admin@weg.com", role: "ADMIN" },
        });
    });
});

// ===========================================================================
// 3. SESSÃO
// ===========================================================================
describe("UsuariosPage — Sessão", () => {
    it("usa e-mail vazio quando o token é inválido", async () => {
        comCookies({ role: "ADMIN", token: "token-invalido" });

        render(await UsuariosPage());

        expect(propsDaLista().logado).toEqual({ email: "", role: "ADMIN" });
    });

    it("usa e-mail vazio quando não há token", async () => {
        comCookies({ role: "ADMIN" });

        render(await UsuariosPage());

        expect(propsDaLista().logado).toEqual({ email: "", role: "ADMIN" });
    });
});
