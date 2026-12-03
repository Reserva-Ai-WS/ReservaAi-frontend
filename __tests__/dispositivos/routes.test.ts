/**
 * @jest-environment node
 */

/**
 * Testes para Route Handler BFF de Dispositivos (src/app/api/dispositivos/route.ts):
 * - GET /api/dispositivos (listagem filtrada por perfil)
 * - POST /api/dispositivos (criação de inventário)
 * - PATCH /api/dispositivos (alteração de disponibilidade)
 * - DELETE /api/dispositivos (remoção de inventário)
 * - Controle de acesso estrito por perfil (MANAGEMENT -> TABLET; WEG -> NOTEBOOK, HEADPHONE)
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

import { GET, POST, PATCH, DELETE } from "@/app/api/dispositivos/route";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";

const mockCookies = cookies as jest.Mock;
const mockApiFetch = apiFetch as jest.Mock;

function fakeCookieStore(role?: string) {
    return {
        get: (name: string) => (name === "role" && role ? { value: role } : undefined),
    };
}

function makeRequest(method: string, body: unknown) {
    return new Request("http://localhost/api/dispositivos", {
        method,
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. CONTROLE DE ACESSO E PERMISSÕES (RN de Perfis)
// ===========================================================================
describe("API /api/dispositivos — Controle de Permissões", () => {
    it("retorna 403 se o usuário não possuir cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await POST(
            makeRequest("POST", { deviceCategory: "TABLET", serialNumbers: ["TB-01"] })
        );

        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.title).toBe("Acesso negado");
    });

    it("retorna 403 se MANAGEMENT tentar gerenciar NOTEBOOK ou HEADPHONE", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));

        const res = await POST(
            makeRequest("POST", { deviceCategory: "NOTEBOOK", serialNumbers: ["NB-01"] })
        );

        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.detail).toBe("Seu perfil não pode gerenciar esse tipo de dispositivo.");
    });

    it("retorna 403 se WEG tentar gerenciar TABLET", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));

        const res = await PATCH(
            makeRequest("PATCH", { deviceCategory: "TABLET", serialNumbers: ["TB-01"] })
        );

        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.detail).toBe("Seu perfil não pode gerenciar esse tipo de dispositivo.");
    });

    it("retorna 400 se o corpo da requisição não for JSON válido", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));

        const res = await POST(makeRequest("POST", "{invalido"));
        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.title).toBe("Requisição inválida");
    });
});

// ===========================================================================
// 2. LISTAGEM (GET)
// ===========================================================================
describe("API /api/dispositivos — Listagem", () => {
    const catalogo = [
        { id: "1", deviceCategory: "TABLET", serialNumber: "TB-01" },
        { id: "2", deviceCategory: "NOTEBOOK", serialNumber: "NB-01" },
        { id: "3", deviceCategory: "HEADPHONE", serialNumber: "HP-01" },
    ];

    it("retorna 403 se o usuário não possuir perfil permitido", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("SENAI"));

        const res = await GET();

        expect(res.status).toBe(403);
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("MANAGEMENT recebe apenas tablets", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify(catalogo), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await GET();
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(mockApiFetch).toHaveBeenCalledWith("/devices");
        expect(body).toEqual([
            { id: "1", deviceCategory: "TABLET", serialNumber: "TB-01" },
        ]);
    });

    it("WEG recebe apenas notebooks e fones", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify(catalogo), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await GET();
        const body = await res.json();

        expect(body).toEqual([
            { id: "2", deviceCategory: "NOTEBOOK", serialNumber: "NB-01" },
            { id: "3", deviceCategory: "HEADPHONE", serialNumber: "HP-01" },
        ]);
    });

    it("devolve lista vazia quando o backend não responde uma lista", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ content: catalogo }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await GET();
        const body = await res.json();

        expect(body).toEqual([]);
    });

    it("repassa o erro do backend", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ title: "Erro interno" }), {
                status: 500,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await GET();

        expect(res.status).toBe(500);
    });
});

// ===========================================================================
// 3. OPERAÇÕES VÁLIDAS
// ===========================================================================
describe("API /api/dispositivos — Operações de Sucesso e Encaminhamento ao Backend", () => {
    it("POST: MANAGEMENT cadastra TABLET com sucesso e repassa para /devices", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await POST(
            makeRequest("POST", {
                deviceCategory: "TABLET",
                serialNumbers: ["TB-101", "TB-102"],
            })
        );

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/devices",
            expect.objectContaining({
                method: "POST",
                body: JSON.stringify({
                    deviceCategory: "TABLET",
                    serialNumbers: ["TB-101", "TB-102"],
                    available: undefined,
                }),
            })
        );
    });

    it("DELETE: WEG remove NOTEBOOK com sucesso", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const res = await DELETE(
            makeRequest("DELETE", {
                deviceCategory: "NOTEBOOK",
                serialNumbers: ["NB-500"],
            })
        );

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/devices",
            expect.objectContaining({
                method: "DELETE",
                body: JSON.stringify({
                    deviceCategory: "NOTEBOOK",
                    serialNumbers: ["NB-500"],
                    available: undefined,
                }),
            })
        );
    });

    it("PATCH: exige que 'available' seja boolean", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));

        const res = await PATCH(
            makeRequest("PATCH", {
                deviceCategory: "HEADPHONE",
                serialNumbers: ["HP-01"],
                available: "sim", // não é boolean
            })
        );

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.detail).toBe("Informe se o dispositivo está disponível ou indisponível.");
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("PATCH: WEG altera disponibilidade com sucesso", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ updated: 1 }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await PATCH(
            makeRequest("PATCH", {
                deviceCategory: "HEADPHONE",
                serialNumbers: ["HP-01"],
                available: false,
            })
        );

        expect(res.status).toBe(200);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/devices",
            expect.objectContaining({
                method: "PATCH",
                body: JSON.stringify({
                    deviceCategory: "HEADPHONE",
                    serialNumbers: ["HP-01"],
                    available: false,
                }),
            })
        );
    });
});
