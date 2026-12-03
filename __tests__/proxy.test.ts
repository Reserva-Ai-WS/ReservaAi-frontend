/**
 * @jest-environment node
 */

/**
 * Testes para src/proxy.ts (middleware do Next 16):
 * - Visitante sem token é redirecionado para /login, exceto quando já está em /login
 * - Usuário logado em /login é redirecionado para a página inicial do seu perfil
 * - ADMIN só pode acessar /usuarios
 * - Demais perfis não podem acessar /usuarios
 * - Token expirado (claim exp do JWT): redireciona para /login e apaga os cookies
 * - Configuração do matcher (ignora /api, /_next e arquivos estáticos)
 */
jest.mock("next/server", () => ({
    NextResponse: {
        redirect: jest.fn((url: URL) => ({
            status: 307,
            location: url.toString(),
            cookies: { delete: jest.fn() },
        })),
        next: jest.fn(() => ({
            status: 200,
            cookies: { delete: jest.fn() },
        })),
    },
}));

import { proxy, config } from "@/proxy";
import { NextResponse } from "next/server";

const mockRedirect = NextResponse.redirect as jest.Mock;
const mockNext = NextResponse.next as jest.Mock;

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
            get: (name: string) => {
                if (name === "token" && token !== undefined) return { value: token };
                if (name === "role" && role !== undefined) return { value: role };
                return undefined;
            },
        },
    } as unknown as Parameters<typeof proxy>[0];
}

function jwtComExpiracao(expEmSegundos: number) {
    const base64Url = (obj: object) =>
        Buffer.from(JSON.stringify(obj)).toString("base64url");
    return `${base64Url({ alg: "HS256" })}.${base64Url({ exp: expEmSegundos })}.assinatura`;
}

function cookiesApagados(res: unknown) {
    return (res as { cookies: { delete: jest.Mock } }).cookies.delete.mock.calls.map(
        ([nome]) => nome
    );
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

describe("proxy() — Token expirado", () => {
    const expirado = () => jwtComExpiracao(Math.floor(Date.now() / 1000) - 60);
    const valido = () => jwtComExpiracao(Math.floor(Date.now() / 1000) + 3600);

    it("redireciona rotas protegidas para /login e apaga os cookies", () => {
        const res = proxy(
            fakeRequest({ path: "/", token: expirado(), role: "WEG" })
        );

        expect(destinoDe(res)).toBe("http://localhost/login");
        expect(cookiesApagados(res)).toEqual(["token", "role"]);
    });

    it("permite ficar em /login e apaga os cookies vencidos", () => {
        const res = proxy(
            fakeRequest({ path: "/login", token: expirado(), role: "WEG" })
        );

        expect(mockRedirect).not.toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(cookiesApagados(res)).toEqual(["token", "role"]);
    });

    it("não apaga cookies quando o token ainda é válido", () => {
        const res = proxy(
            fakeRequest({ path: "/login", token: valido(), role: "WEG" })
        );

        expect(destinoDe(res)).toBe("http://localhost/");
        expect(cookiesApagados(res)).toEqual([]);
    });

    it("não trata como expirado um token sem exp legível", () => {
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
