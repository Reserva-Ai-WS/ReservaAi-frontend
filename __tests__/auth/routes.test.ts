/**
 * @jest-environment node
 */

/**
 * Testes de integração para as rotas BFF de autenticação:
 * - POST /api/auth/login: repasse de credenciais, cópia dos Set-Cookie e erros
 * - POST /api/auth/logout: repasse do cookie, redirect 303 e limpeza de cookies
 */
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const API_URL = "http://backend.test/api/v1";
const originalApiUrl = process.env.API_URL;

function loginRequest(body: unknown = { email: "ana@weg.com", senha: "segredo" }) {
    return new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

function backendResponse(
    body: string,
    init?: { status?: number; cookies?: string[] }
) {
    const headers = new Headers({ "Content-Type": "application/json" });
    for (const cookie of init?.cookies ?? []) {
        headers.append("set-cookie", cookie);
    }

    return new Response(body, {
        status: init?.status ?? 200,
        headers,
    });
}

beforeAll(() => {
    process.env.API_URL = API_URL;
});

afterAll(() => {
    if (originalApiUrl === undefined) delete process.env.API_URL;
    else process.env.API_URL = originalApiUrl;
});

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
});

// ===========================================================================
// 1. POST /api/auth/login
// ===========================================================================
describe("POST /api/auth/login", () => {
    it("repassa o corpo e o Content-Type para /auth/login", async () => {
        mockFetch.mockResolvedValue(backendResponse(JSON.stringify({ token: "abc" })));

        const res = await login(loginRequest({ email: "ana@weg.com", senha: "segredo" }));

        expect(res.status).toBe(200);
        expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "ana@weg.com", senha: "segredo" }),
        });
        await expect(res.json()).resolves.toEqual({ ok: true });
    });

    it("copia todos os Set-Cookie devolvidos pelo backend", async () => {
        mockFetch.mockResolvedValue(
            backendResponse(JSON.stringify({ token: "abc" }), {
                cookies: [
                    "token=abc; Path=/; HttpOnly",
                    "role=WEG; Path=/; HttpOnly",
                ],
            })
        );

        const res = await login(loginRequest());

        const cookies = res.headers.getSetCookie();
        expect(cookies).toHaveLength(2);
        expect(cookies[0]).toContain("token=abc");
        expect(cookies[1]).toContain("role=WEG");
    });

    it("não adiciona Set-Cookie quando o backend não envia nenhum", async () => {
        mockFetch.mockResolvedValue(backendResponse(JSON.stringify({ token: "abc" })));

        const res = await login(loginRequest());

        expect(res.headers.getSetCookie()).toEqual([]);
    });

    it("repassa o status e devolve erro de autenticação quando o backend falha", async () => {
        mockFetch.mockResolvedValue(
            backendResponse(JSON.stringify({ detail: "Credenciais inválidas." }), {
                status: 401,
                cookies: ["token=invalido; Path=/"],
            })
        );

        const res = await login(loginRequest());

        expect(res.status).toBe(401);
        await expect(res.json()).resolves.toEqual({ error: "Falha na autenticação" });
        expect(res.headers.getSetCookie()).toEqual([]);
    });
});

// ===========================================================================
// 2. POST /api/auth/logout
// ===========================================================================
describe("POST /api/auth/logout", () => {
    function logoutRequest(cookie?: string) {
        return new Request("http://localhost/api/auth/logout", {
            method: "POST",
            headers: cookie ? { cookie } : undefined,
        });
    }

    it("repassa o cookie da requisição para /auth/logout", async () => {
        mockFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await logout(logoutRequest("token=abc; role=WEG"));

        expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/auth/logout`, {
            method: "POST",
            headers: { cookie: "token=abc; role=WEG" },
        });
    });

    it("envia cookie vazio quando a requisição não possui cookie", async () => {
        mockFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await logout(logoutRequest());

        expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/auth/logout`, {
            method: "POST",
            headers: { cookie: "" },
        });
    });

    it("redireciona para /login com status 303", async () => {
        mockFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await logout(logoutRequest("token=abc"));

        expect(res.status).toBe(303);
        expect(res.headers.get("location")).toBe("http://localhost/login");
    });

    it("limpa os cookies e redireciona mesmo quando o backend está inacessível", async () => {
        mockFetch.mockRejectedValue(new Error("backend fora do ar"));

        const res = await logout(logoutRequest("token=abc"));

        expect(res.status).toBe(303);
        expect(res.headers.get("location")).toBe("http://localhost/login");
        const cookies = res.headers.getSetCookie().join("\n");
        expect(cookies).toContain("token=");
        expect(cookies).toContain("role=");
    });

    it("limpa os cookies token e role", async () => {
        mockFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await logout(logoutRequest("token=abc; role=WEG"));

        const cookies = res.headers.getSetCookie().join("\n");
        expect(cookies).toContain("token=");
        expect(cookies).toContain("role=");
    });
});
