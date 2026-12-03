/**
 * @jest-environment node
 */

/**
 * Testes de integração para os Route Handlers BFF relacionados a salas:
 * - GET/POST /api/salas
 * - PATCH/DELETE /api/salas/[id]
 * - GET /api/reservas/salas/disponiveis
 *
 * Cobre controle de acesso (somente WEG), validação de corpo, encaminhamento
 * ao backend, repasse de status e Content-Type.
 */

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("next/headers", () => ({
    cookies: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
    apiFetch: jest.fn(),
}));

jest.mock("next/server", () => {
    class FakeNextResponse extends Response {
        constructor(body: BodyInit | null, init?: ResponseInit) {
            super(body, init);
        }

        static json(body: unknown, init?: ResponseInit) {
            return new FakeNextResponse(JSON.stringify(body), {
                ...init,
                headers: {
                    "Content-Type": "application/json",
                    ...(init?.headers as Record<string, string>),
                },
            });
        }
    }

    return { NextResponse: FakeNextResponse };
});

import { GET as getSalas, POST as postSalas } from "@/app/api/salas/route";
import {
    PATCH as patchSala,
    DELETE as deleteSala,
} from "@/app/api/salas/[id]/route";
import { GET as getSalasDisponiveis } from "@/app/api/reservas/salas/disponiveis/route";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";

const mockCookies = cookies as jest.Mock;
const mockApiFetch = apiFetch as jest.Mock;

function fakeCookieStore(role?: string) {
    return {
        get: (name: string) => (name === "role" && role ? { value: role } : undefined),
    };
}

function makeRequest(url: string, method: string, body?: unknown) {
    return new Request(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body:
            body === undefined
                ? undefined
                : typeof body === "string"
                  ? body
                  : JSON.stringify(body),
    });
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
    jest.clearAllMocks();
    mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
});

// ===========================================================================
// 1. GET /api/salas
// ===========================================================================
describe("GET /api/salas", () => {
    it("repassa a listagem de /rooms com status e Content-Type", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify([
                    { id: "101", capacity: 10, location: "Sala de Reunião A" },
                ]),
                {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                }
            )
        );

        const res = await getSalas();

        expect(mockApiFetch).toHaveBeenCalledWith("/rooms");
        expect(res.status).toBe(200);
        expect(res.headers.get("Content-Type")).toBe("application/json");
        await expect(res.json()).resolves.toEqual([
            { id: "101", capacity: 10, location: "Sala de Reunião A" },
        ]);
    });

    it("repassa erros do backend (ex.: 401)", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Não autorizado", status: 401, detail: "Token expirado." }),
                {
                    status: 401,
                    headers: { "Content-Type": "application/problem+json" },
                }
            )
        );

        const res = await getSalas();

        expect(res.status).toBe(401);
        expect(res.headers.get("Content-Type")).toBe("application/problem+json");
        await expect(res.json()).resolves.toMatchObject({ detail: "Token expirado." });
    });

    it("usa application/json quando o backend não informa Content-Type", async () => {
        mockApiFetch.mockResolvedValue({
            status: 200,
            text: async () => "ok",
            headers: { get: () => null },
        });

        const res = await getSalas();

        expect(res.headers.get("Content-Type")).toBe("application/json");
        await expect(res.text()).resolves.toBe("ok");
    });
});

// ===========================================================================
// 2. POST /api/salas
// ===========================================================================
describe("POST /api/salas", () => {
    it("retorna 403 quando não há cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await postSalas(
            makeRequest("http://localhost/api/salas", "POST", {
                capacity: 10,
                location: "Sala X",
            })
        );

        expect(res.status).toBe(403);
        await expect(res.json()).resolves.toMatchObject({
            title: "Acesso negado",
            detail: "Somente o perfil WEG pode cadastrar salas.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("retorna 403 quando o perfil não é WEG", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));

        const res = await postSalas(
            makeRequest("http://localhost/api/salas", "POST", {
                capacity: 10,
                location: "Sala X",
            })
        );

        expect(res.status).toBe(403);
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("retorna 400 quando o corpo não é JSON válido", async () => {
        const res = await postSalas(
            makeRequest("http://localhost/api/salas", "POST", "{invalido")
        );

        expect(res.status).toBe(400);
        await expect(res.json()).resolves.toMatchObject({
            title: "Requisição inválida",
            detail: "O corpo da requisição não é um JSON válido.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("encaminha capacity/location para /rooms/register e repassa a resposta", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ id: "room-1", capacity: 30, location: "Sala Nova" }),
                {
                    status: 201,
                    headers: { "Content-Type": "application/json" },
                }
            )
        );

        const res = await postSalas(
            makeRequest("http://localhost/api/salas", "POST", {
                capacity: 30,
                location: "Sala Nova",
            })
        );

        expect(res.status).toBe(201);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/rooms/register",
            expect.objectContaining({
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ capacity: 30, location: "Sala Nova" }),
            })
        );
        await expect(res.json()).resolves.toMatchObject({ id: "room-1" });
    });

    it("repassa erros de validação do backend (ex.: 409)", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Conflito", status: 409, detail: "Sala já cadastrada." }),
                {
                    status: 409,
                    headers: { "Content-Type": "application/problem+json" },
                }
            )
        );

        const res = await postSalas(
            makeRequest("http://localhost/api/salas", "POST", {
                capacity: 10,
                location: "Sala X",
            })
        );

        expect(res.status).toBe(409);
        await expect(res.json()).resolves.toMatchObject({ detail: "Sala já cadastrada." });
    });
});

// ===========================================================================
// 3. PATCH /api/salas/[id]
// ===========================================================================
describe("PATCH /api/salas/[id]", () => {
    it("retorna 403 quando não há cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await patchSala(
            makeRequest("http://localhost/api/salas/101", "PATCH", { disponivel: true }),
            params("101")
        );

        expect(res.status).toBe(403);
        await expect(res.json()).resolves.toMatchObject({
            title: "Acesso negado",
            detail: "Somente o Funcionário WEG pode alterar salas.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("retorna 403 quando o perfil não é WEG", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("SENAI"));

        const res = await patchSala(
            makeRequest("http://localhost/api/salas/101", "PATCH", { disponivel: true }),
            params("101")
        );

        expect(res.status).toBe(403);
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("retorna 400 quando o corpo não é JSON válido", async () => {
        const res = await patchSala(
            makeRequest("http://localhost/api/salas/101", "PATCH", "{invalido"),
            params("101")
        );

        expect(res.status).toBe(400);
        await expect(res.json()).resolves.toMatchObject({ title: "Requisição inválida" });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it.each([undefined, "true", 1, null])(
        "retorna 400 quando disponivel não é boolean (%p)",
        async (disponivel) => {
            const res = await patchSala(
                makeRequest("http://localhost/api/salas/101", "PATCH", { disponivel }),
                params("101")
            );

            expect(res.status).toBe(400);
            await expect(res.json()).resolves.toMatchObject({
                detail: "Informe se a sala está disponível ou indisponível.",
            });
            expect(mockApiFetch).not.toHaveBeenCalled();
        }
    );

    it("encaminha availability para /rooms/:id/availability e retorna 204", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await patchSala(
            makeRequest("http://localhost/api/salas/101", "PATCH", { disponivel: false }),
            params("101")
        );

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/rooms/101/availability",
            expect.objectContaining({
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ availability: "UNAVAILABLE" }),
            })
        );
    });

    it("codifica o id na URL do backend", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await patchSala(
            makeRequest("http://localhost/api/salas/sala%201", "PATCH", { disponivel: true }),
            params("sala 1")
        );

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/rooms/sala%201/availability",
            expect.objectContaining({ method: "PATCH" })
        );
    });

    it("repassa erros do backend quando a alteração falha", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Conflito", status: 409, detail: "Sala em uso." }),
                {
                    status: 409,
                    headers: { "Content-Type": "application/problem+json" },
                }
            )
        );

        const res = await patchSala(
            makeRequest("http://localhost/api/salas/101", "PATCH", { disponivel: true }),
            params("101")
        );

        expect(res.status).toBe(409);
        expect(res.headers.get("Content-Type")).toBe("application/problem+json");
        await expect(res.json()).resolves.toMatchObject({ detail: "Sala em uso." });
    });
});

// ===========================================================================
// 4. DELETE /api/salas/[id]
// ===========================================================================
describe("DELETE /api/salas/[id]", () => {
    it("retorna 403 quando não há cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await deleteSala(
            makeRequest("http://localhost/api/salas/101", "DELETE"),
            params("101")
        );

        expect(res.status).toBe(403);
        await expect(res.json()).resolves.toMatchObject({
            title: "Acesso negado",
            detail: "Somente o perfil WEG pode remover salas.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("retorna 403 quando o perfil não é WEG", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));

        const res = await deleteSala(
            makeRequest("http://localhost/api/salas/101", "DELETE"),
            params("101")
        );

        expect(res.status).toBe(403);
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("encaminha DELETE para /rooms/:id e retorna 204", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await deleteSala(
            makeRequest("http://localhost/api/salas/101", "DELETE"),
            params("101")
        );

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/rooms/101",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("codifica o id na URL do backend", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await deleteSala(
            makeRequest("http://localhost/api/salas/sala%201", "DELETE"),
            params("sala 1")
        );

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/rooms/sala%201",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("repassa erros do backend (ex.: 404)", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Não encontrado", status: 404, detail: "Sala inexistente." }),
                {
                    status: 404,
                    headers: { "Content-Type": "application/problem+json" },
                }
            )
        );

        const res = await deleteSala(
            makeRequest("http://localhost/api/salas/inexistente", "DELETE"),
            params("inexistente")
        );

        expect(res.status).toBe(404);
        await expect(res.json()).resolves.toMatchObject({ detail: "Sala inexistente." });
    });
});

// ===========================================================================
// 5. GET /api/reservas/salas/disponiveis
// ===========================================================================
describe("GET /api/reservas/salas/disponiveis", () => {
    it("encaminha startAt/endAt para /reserves/rooms/available", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify([{ id: "101", location: "Sala de Reunião A" }]),
                {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                }
            )
        );

        const res = await getSalasDisponiveis(
            makeRequest(
                "http://localhost/api/reservas/salas/disponiveis?startAt=2026-06-15T11%3A00%3A00.000Z&endAt=2026-06-15T13%3A00%3A00.000Z",
                "GET"
            )
        );

        expect(res.status).toBe(200);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/rooms/available?startAt=2026-06-15T11%3A00%3A00.000Z&endAt=2026-06-15T13%3A00%3A00.000Z"
        );
        await expect(res.json()).resolves.toEqual([
            { id: "101", location: "Sala de Reunião A" },
        ]);
    });

    it("envia parâmetros vazios quando startAt/endAt não são informados", async () => {
        mockApiFetch.mockResolvedValue(
            new Response("[]", {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        await getSalasDisponiveis(
            makeRequest("http://localhost/api/reservas/salas/disponiveis", "GET")
        );

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/rooms/available?startAt=&endAt="
        );
    });

    it("repassa status e erro do backend", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Erro", status: 500, detail: "Falha ao consultar." }),
                {
                    status: 500,
                    headers: { "Content-Type": "application/problem+json" },
                }
            )
        );

        const res = await getSalasDisponiveis(
            makeRequest(
                "http://localhost/api/reservas/salas/disponiveis?startAt=a&endAt=b",
                "GET"
            )
        );

        expect(res.status).toBe(500);
        expect(res.headers.get("Content-Type")).toBe("application/problem+json");
        await expect(res.json()).resolves.toMatchObject({ detail: "Falha ao consultar." });
    });
});
