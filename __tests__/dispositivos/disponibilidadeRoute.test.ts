/**
 * @jest-environment node
 */

/**
 * Testes de integração para o Route Handler BFF de disponibilidade de
 * dispositivos (src/app/api/reservas/dispositivos/disponibilidade/route.ts):
 * - Validação do tipo de dispositivo (400)
 * - Mapeamento do tipo para deviceCategory
 * - Repasse opcional de startAt/endAt (somente quando ambos existem)
 * - Repasse de status, corpo e Content-Type
 */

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

import { GET } from "@/app/api/reservas/dispositivos/disponibilidade/route";
import { apiFetch } from "@/lib/api";

const mockApiFetch = apiFetch as jest.Mock;

function makeRequest(query: string) {
    return new Request(
        `http://localhost/api/reservas/dispositivos/disponibilidade${query}`
    );
}

function urlDoBackend() {
    return mockApiFetch.mock.calls[0][0] as string;
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. VALIDAÇÃO DO TIPO
// ===========================================================================
describe("GET /api/reservas/dispositivos/disponibilidade — Validação", () => {
    it("retorna 400 quando o tipo não é informado", async () => {
        const res = await GET(makeRequest(""));

        expect(res.status).toBe(400);
        await expect(res.json()).resolves.toMatchObject({
            title: "Requisição inválida",
            detail: "Tipo de dispositivo inválido.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it.each(["SALA", "TIPO_INEXISTENTE", "tablet"])(
        "retorna 400 para o tipo inválido %p",
        async (tipo) => {
            const res = await GET(makeRequest(`?tipo=${tipo}`));

            expect(res.status).toBe(400);
            expect(mockApiFetch).not.toHaveBeenCalled();
        }
    );
});

// ===========================================================================
// 2. ENCAMINHAMENTO
// ===========================================================================
describe("GET /api/reservas/dispositivos/disponibilidade — Encaminhamento", () => {
    it.each(["TABLET", "NOTEBOOK", "HEADPHONE"])(
        "mapeia o tipo %s para deviceCategory",
        async (tipo) => {
            mockApiFetch.mockResolvedValue(
                new Response(JSON.stringify({ available: 3 }), {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                })
            );

            const res = await GET(makeRequest(`?tipo=${tipo}`));

            expect(res.status).toBe(200);
            const url = new URL(urlDoBackend(), "http://localhost");
            expect(url.pathname).toBe("/reserves/devices/available");
            expect(url.searchParams.get("deviceCategory")).toBe(tipo);
            expect(url.searchParams.has("startAt")).toBe(false);
            expect(url.searchParams.has("endAt")).toBe(false);
        }
    );

    it("repassa startAt e endAt quando ambos são informados", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ available: 1 }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        await GET(
            makeRequest(
                "?tipo=NOTEBOOK&startAt=2026-06-15T11%3A00%3A00.000Z&endAt=2026-06-15T13%3A00%3A00.000Z"
            )
        );

        const url = new URL(urlDoBackend(), "http://localhost");
        expect(url.searchParams.get("startAt")).toBe("2026-06-15T11:00:00.000Z");
        expect(url.searchParams.get("endAt")).toBe("2026-06-15T13:00:00.000Z");
    });

    it("não repassa o período quando apenas um dos extremos é informado", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ available: 1 }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        await GET(
            makeRequest("?tipo=TABLET&startAt=2026-06-15T11%3A00%3A00.000Z")
        );

        const url = new URL(urlDoBackend(), "http://localhost");
        expect(url.searchParams.has("startAt")).toBe(false);
        expect(url.searchParams.has("endAt")).toBe(false);
    });

    it("repassa o corpo e o status do backend", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ available: 7 }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await GET(makeRequest("?tipo=TABLET"));

        await expect(res.json()).resolves.toEqual({ available: 7 });
    });

    it("repassa erros do backend e usa Content-Type padrão quando ausente", async () => {
        mockApiFetch.mockResolvedValue({
            status: 503,
            text: async () => JSON.stringify({ detail: "Serviço indisponível." }),
            headers: { get: () => null },
        });

        const res = await GET(makeRequest("?tipo=TABLET"));

        expect(res.status).toBe(503);
        expect(res.headers.get("Content-Type")).toBe("application/json");
        await expect(res.json()).resolves.toMatchObject({
            detail: "Serviço indisponível.",
        });
    });
});
