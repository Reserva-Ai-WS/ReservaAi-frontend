/**
 * @jest-environment node
 */

/**
 * Testes para Route Handler PATCH /api/usuarios/[id]:
 * - Controle de acesso (apenas ADMIN)
 * - Encaminhamento correto ao backend PATCH /users/{id}
 * - Tratamento de corpo JSON inválido
 * - Repasse de respostas de sucesso (200) e erros RFC 7807
 */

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

import { PATCH, PUT } from "@/app/api/usuarios/[id]/route";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";

const mockCookies = cookies as jest.Mock;
const mockApiFetch = apiFetch as jest.Mock;

function fakeCookieStore(role?: string) {
    return {
        get: (name: string) => {
            if (name === "role") return role ? { value: role } : undefined;
            if (name === "token") return { value: "fake-token" };
            return undefined;
        },
    };
}

function makePatchRequest(url: string, body: unknown) {
    return new Request(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

const dadosAtualizacao = {
    registration: "54321",
    name: "Maria Silva Editada",
    email: "maria.editada@weg.net",
    role: "MANAGEMENT",
};

describe("PATCH /api/usuarios/[id] — alteração de usuário", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe("Controle de acesso", () => {
        it.each(["WEG", "SENAI", "MANAGEMENT", ""])(
            "retorna 403 para role não autorizada: '%s'",
            async (role) => {
                mockCookies.mockResolvedValue(fakeCookieStore(role || undefined));

                const req = makePatchRequest("http://localhost/api/usuarios/uuid-1", dadosAtualizacao);
                const res = await PATCH(req, { params: Promise.resolve({ id: "uuid-1" }) });

                expect(res.status).toBe(403);
                expect(mockApiFetch).not.toHaveBeenCalled();
            }
        );
    });

    describe("Execução com sucesso", () => {
        it("encaminha os dados atualizados para PATCH /users/{id} no backend e retorna 200", async () => {
            mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
            mockApiFetch.mockResolvedValue(
                new Response(JSON.stringify({ id: "uuid-1", ...dadosAtualizacao }), {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                })
            );

            const req = makePatchRequest("http://localhost/api/usuarios/uuid-1", dadosAtualizacao);
            const res = await PATCH(req, { params: Promise.resolve({ id: "uuid-1" }) });

            expect(res.status).toBe(200);
            expect(mockApiFetch).toHaveBeenCalledWith(
                "/users/uuid-1",
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dadosAtualizacao),
                }
            );

            const body = await res.json();
            expect(body).toMatchObject(dadosAtualizacao);
        });

        it("funciona quando chamado via PUT", async () => {
            mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
            mockApiFetch.mockResolvedValue(
                new Response(JSON.stringify({ id: "uuid-1", ...dadosAtualizacao }), {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                })
            );

            const req = new Request("http://localhost/api/usuarios/uuid-1", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dadosAtualizacao),
            });
            const res = await PUT(req, { params: Promise.resolve({ id: "uuid-1" }) });

            expect(res.status).toBe(200);
            expect(mockApiFetch).toHaveBeenCalledWith(
                "/users/uuid-1",
                expect.objectContaining({ method: "PATCH" })
            );
        });
    });

    describe("Tratamento de erros", () => {
        it("retorna 400 quando o corpo da requisição for JSON inválido", async () => {
            mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));

            const req = new Request("http://localhost/api/usuarios/uuid-1", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: "corpo-invalido",
            });

            const res = await PATCH(req, { params: Promise.resolve({ id: "uuid-1" }) });
            expect(res.status).toBe(400);
            expect(mockApiFetch).not.toHaveBeenCalled();
        });

        it("repassa o status e corpo de erro RFC 7807 retornado pelo backend", async () => {
            mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
            const problem = {
                title: "Conflito",
                detail: "E-mail já está em uso por outro usuário.",
                status: 409,
            };
            mockApiFetch.mockResolvedValue(
                new Response(JSON.stringify(problem), {
                    status: 409,
                    headers: { "Content-Type": "application/problem+json" },
                })
            );

            const req = makePatchRequest("http://localhost/api/usuarios/uuid-1", dadosAtualizacao);
            const res = await PATCH(req, { params: Promise.resolve({ id: "uuid-1" }) });

            expect(res.status).toBe(409);
            const body = await res.json();
            expect(body).toEqual(problem);
        });
    });
});
