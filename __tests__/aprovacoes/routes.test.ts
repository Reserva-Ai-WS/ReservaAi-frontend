/**
 * @jest-environment node
 */

/**
 * Testes de integração para o Route Handler BFF de ações de reserva
 * (src/app/api/reservas/[tipo]/[id]/[acao]/route.ts):
 * - Controle de acesso por ROLES_APROVADORES (WEG, SENAI, MANAGEMENT)
 * - Validação de segmento (tipo) e ação
 * - Repasse do corpo (inclusive JSON inválido) para /reservas/:tipo/:id/:acao
 * - Retorno 204 em sucesso e repasse de erros do backend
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

import { PATCH } from "@/app/api/reservas/[tipo]/[id]/[acao]/route";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";

const mockCookies = cookies as jest.Mock;
const mockApiFetch = apiFetch as jest.Mock;

function fakeCookieStore(role?: string) {
    return {
        get: (name: string) => (name === "role" && role ? { value: role } : undefined),
    };
}

function makeRequest(body?: unknown) {
    return new Request("http://localhost/api/reservas/salas/res-1/aprovar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body:
            body === undefined
                ? undefined
                : typeof body === "string"
                  ? body
                  : JSON.stringify(body),
    });
}

function params(tipo: string, id: string, acao: string) {
    return { params: Promise.resolve({ tipo, id, acao }) };
}

beforeEach(() => {
    jest.clearAllMocks();
    mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
});

// ===========================================================================
// 1. CONTROLE DE ACESSO
// ===========================================================================
describe("PATCH /api/reservas/[tipo]/[id]/[acao] — Controle de acesso", () => {
    it("retorna 403 quando não há cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await PATCH(
            makeRequest({ motivo: "ok" }),
            params("salas", "res-1", "aprovar")
        );

        expect(res.status).toBe(403);
        await expect(res.json()).resolves.toMatchObject({
            title: "Acesso negado",
            detail: "Você não tem permissão para esta ação.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it.each(["ADMIN", "VISITANTE", ""])(
        "retorna 403 para o perfil não aprovador %p",
        async (role) => {
            mockCookies.mockResolvedValue(fakeCookieStore(role || undefined));

            const res = await PATCH(
                makeRequest({ motivo: "ok" }),
                params("salas", "res-1", "aprovar")
            );

            expect(res.status).toBe(403);
            expect(mockApiFetch).not.toHaveBeenCalled();
        }
    );

    it.each(["WEG", "SENAI", "MANAGEMENT"])(
        "permite o perfil aprovador %s",
        async (role) => {
            mockCookies.mockResolvedValue(fakeCookieStore(role));
            mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

            const res = await PATCH(
                makeRequest({ motivo: "ok" }),
                params("salas", "res-1", "aprovar")
            );

            expect(res.status).toBe(204);
            expect(mockApiFetch).toHaveBeenCalled();
        }
    );
});

// ===========================================================================
// 2. VALIDAÇÃO DE TIPO E AÇÃO
// ===========================================================================
describe("PATCH /api/reservas/[tipo]/[id]/[acao] — Validação", () => {
    it.each([
        ["tipo-invalido", "aprovar"],
        ["salas", "acao-invalida"],
        ["tipo-invalido", "acao-invalida"],
        ["", ""],
    ])(
        "retorna 400 para tipo=%p e ação=%p",
        async (tipo, acao) => {
            const res = await PATCH(
                makeRequest({ motivo: "ok" }),
                params(tipo, "res-1", acao)
            );

            expect(res.status).toBe(400);
            await expect(res.json()).resolves.toMatchObject({
                title: "Requisição inválida",
                detail: "Tipo de reserva ou ação inválidos.",
            });
            expect(mockApiFetch).not.toHaveBeenCalled();
        }
    );

    it.each([
        ["salas", "aprovar"],
        ["salas", "recusar"],
        ["salas", "cancelar"],
        ["tablets", "aprovar"],
        ["notebooks", "recusar"],
    ])("aceita o segmento %p com a ação %p", async (tipo, acao) => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await PATCH(makeRequest({}), params(tipo, "res-1", acao));

        expect(res.status).toBe(204);
    });
});

// ===========================================================================
// 3. ENCAMINHAMENTO AO BACKEND
// ===========================================================================
describe("PATCH /api/reservas/[tipo]/[id]/[acao] — Encaminhamento", () => {
    it("encaminha PATCH para /reservas/:tipo/:id/:acao com o corpo recebido", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await PATCH(
            makeRequest({ motivo: "Sala necessária para treinamento." }),
            params("salas", "res-123", "recusar")
        );

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reservas/salas/res-123/recusar",
            expect.objectContaining({
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ motivo: "Sala necessária para treinamento." }),
            })
        );
    });

    it("codifica o id na URL do backend", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await PATCH(makeRequest({}), params("salas", "res 1/2", "aprovar"));

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reservas/salas/res%201%2F2/aprovar",
            expect.objectContaining({ method: "PATCH" })
        );
    });

    it("envia {} quando o corpo não é um JSON válido", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await PATCH(
            makeRequest("{invalido"),
            params("salas", "res-1", "aprovar")
        );

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reservas/salas/res-1/aprovar",
            expect.objectContaining({ body: "{}" })
        );
    });

    it("envia {} quando não há corpo", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        await PATCH(makeRequest(), params("salas", "res-1", "aprovar"));

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reservas/salas/res-1/aprovar",
            expect.objectContaining({ body: "{}" })
        );
    });

    it("cancela a reserva de sala aprovada em /reserves/rooms/:id/approved", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 200 }));

        await PATCH(makeRequest(), params("salas", "res-1", "cancelar"));

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/rooms/res-1/approved",
            expect.objectContaining({ method: "PATCH" })
        );
    });

    it("retorna 501 ao cancelar reserva de dispositivo, que o backend ainda não suporta", async () => {
        const res = await PATCH(makeRequest(), params("headphones", "res-1", "cancelar"));

        expect(res.status).toBe(501);
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("repassa status, corpo e Content-Type de erro do backend", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Conflito", status: 409, detail: "Reserva já aprovada." }),
                {
                    status: 409,
                    headers: { "Content-Type": "application/problem+json" },
                }
            )
        );

        const res = await PATCH(
            makeRequest({}),
            params("salas", "res-1", "aprovar")
        );

        expect(res.status).toBe(409);
        expect(res.headers.get("Content-Type")).toBe("application/problem+json");
        await expect(res.json()).resolves.toMatchObject({ detail: "Reserva já aprovada." });
    });
});
