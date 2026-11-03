/**
 * @jest-environment node
 */

/**
 * Testes para src/proxy.ts (middleware do Next 16):
 * - Visitante sem token é redirecionado para /login, exceto quando já está em /login
 * - Usuário logado em /login é redirecionado para a página inicial do seu perfil
 * - ADMIN só pode acessar /usuarios
 * - Demais perfis não podem acessar /usuarios
 * - Configuração do matcher (ignora /api, /_next e arquivos estáticos)
 */
jest.mock("next/server", () => ({
    NextResponse: {
        redirect: jest.fn((url: URL) => ({
            status: 307,
            location: url.toString(),
        })),
    },
}));

import { proxy, config } from "@/proxy";
import { NextResponse } from "next/server";

const mockRedirect = NextResponse.redirect as jest.Mock;

type FakeRequestOptions = {
    path: string;
    token?: string;
    role?: string;
};

function fakeRequest({ path, token, role }: FakeRequestOptions) {
    return {
        url: `http://localhost${path}`,
        nextUrl: { pathname: path },
        cookies: {
            has: (name: string) => name === "token" && token !== undefined,
            get: (name: string) =>
                name === "role" && role !== undefined ? { value: role } : undefined,
        },
    } as unknown as Parameters<typeof proxy>[0];
}

function destinoDe(res: unknown) {
    return (res as { location: string }).location;
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe("proxy() — Visitante sem token", () => {
    it("redireciona rotas protegidas para /login", () => {
        const res = proxy(fakeRequest({ path: "/" }));

        expect(destinoDe(res)).toBe("http://localhost/login");
        expect(mockRedirect).toHaveBeenCalledTimes(1);
    });

    it.each(["/minhas-reservas", "/aprovacoes", "/usuarios"])(
        "redireciona %s para /login",
        (path) => {
            expect(destinoDe(proxy(fakeRequest({ path })))).toBe(
                "http://localhost/login"
            );
        }
    );

    it("não redireciona quando já está em /login", () => {
        const res = proxy(fakeRequest({ path: "/login" }));

        expect(res).toBeUndefined();
        expect(mockRedirect).not.toHaveBeenCalled();
    });
});

describe("proxy() — Usuário logado em /login", () => {
    it("redireciona perfis comuns para /", () => {
        const res = proxy(fakeRequest({ path: "/login", token: "abc", role: "WEG" }));

        expect(destinoDe(res)).toBe("http://localhost/");
    });

    it("redireciona ADMIN para /usuarios", () => {
        const res = proxy(
            fakeRequest({ path: "/login", token: "abc", role: "ADMIN" })
        );

        expect(destinoDe(res)).toBe("http://localhost/usuarios");
    });
});

describe("proxy() — Controle de acesso do ADMIN", () => {
    it("redireciona ADMIN de qualquer rota para /usuarios", () => {
        expect(
            destinoDe(
                proxy(fakeRequest({ path: "/minhas-reservas", token: "abc", role: "ADMIN" }))
            )
        ).toBe("http://localhost/usuarios");
    });

    it("permite ADMIN acessar /usuarios", () => {
        const res = proxy(
            fakeRequest({ path: "/usuarios", token: "abc", role: "ADMIN" })
        );

        expect(res).toBeUndefined();
        expect(mockRedirect).not.toHaveBeenCalled();
    });
});

describe("proxy() — Bloqueio de /usuarios para não-admin", () => {
    it.each(["WEG", "SENAI", "MANAGEMENT"])(
        "redireciona o perfil %s de /usuarios para /",
        (role) => {
            const res = proxy(
                fakeRequest({ path: "/usuarios", token: "abc", role })
            );

            expect(destinoDe(res)).toBe("http://localhost/");
        }
    );

    it("trata token sem role como não-admin", () => {
        const res = proxy(fakeRequest({ path: "/usuarios", token: "abc" }));

        expect(destinoDe(res)).toBe("http://localhost/");
    });

    it("permite não-admin acessar a página inicial", () => {
        const res = proxy(fakeRequest({ path: "/", token: "abc", role: "SENAI" }));

        expect(res).toBeUndefined();
        expect(mockRedirect).not.toHaveBeenCalled();
    });
});

describe("proxy — config.matcher", () => {
    it("ignora /api, /_next e arquivos com extensão", () => {
        expect(config.matcher).toEqual(["/((?!api|_next|.*\\..*).*)"]);
    });
});
