/**
 * @jest-environment node
 */

/**
 * Testes unitários para src/lib/api.ts (apiFetch):
 * - Monta a URL com API_URL + path
 * - Lê o token do cookie e envia Authorization: Bearer
 * - Define Accept e cache: "no-store"
 * - Preserva headers/método/corpo informados pelo chamador
 */
jest.mock("next/headers", () => ({
    cookies: jest.fn(),
}));

import { apiFetch } from "@/lib/api";
import { cookies } from "next/headers";

const mockCookies = cookies as jest.Mock;
const mockFetch = jest.fn();

global.fetch = mockFetch as unknown as typeof fetch;

const API_URL = "http://backend.test/api/v1";
const originalApiUrl = process.env.API_URL;

function cookieStore(token?: string) {
    return {
        get: (name: string) =>
            name === "token" && token !== undefined ? { value: token } : undefined,
    };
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
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
});

describe("apiFetch() — URL, token e headers padrão", () => {
    it("monta API_URL + path e envia o token do cookie como Bearer", async () => {
        mockCookies.mockResolvedValue(cookieStore("jwt-123"));

        await apiFetch("/rooms");

        expect(mockFetch).toHaveBeenCalledTimes(1);
        const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect(url).toBe(`${API_URL}/rooms`);
        expect(init.cache).toBe("no-store");

        const headers = init.headers as Headers;
        expect(headers.get("Accept")).toBe("application/json, application/problem+json");
        expect(headers.get("Authorization")).toBe("Bearer jwt-123");
    });

    it("não envia Authorization quando não há cookie de token", async () => {
        mockCookies.mockResolvedValue(cookieStore(undefined));

        await apiFetch("/rooms");

        const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        const headers = init.headers as Headers;
        expect(headers.get("Authorization")).toBeNull();
        expect(headers.get("Accept")).toBe("application/json, application/problem+json");
    });

    it("não envia Authorization quando o token é uma string vazia", async () => {
        mockCookies.mockResolvedValue(cookieStore(""));

        await apiFetch("/rooms");

        const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect((init.headers as Headers).get("Authorization")).toBeNull();
    });

    it("retorna a resposta do fetch sem alterá-la", async () => {
        const resposta = { ok: true, status: 201 };
        mockFetch.mockResolvedValue(resposta);
        mockCookies.mockResolvedValue(cookieStore("jwt-123"));

        await expect(apiFetch("/rooms")).resolves.toBe(resposta);
    });
});

describe("apiFetch() — Preservação da requisição do chamador", () => {
    it("preserva método, corpo e Content-Type informados", async () => {
        mockCookies.mockResolvedValue(cookieStore("jwt-123"));

        await apiFetch("/rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ capacity: 10, location: "Sala X" }),
        });

        const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        const headers = init.headers as Headers;
        expect(init.method).toBe("POST");
        expect(init.body).toBe(JSON.stringify({ capacity: 10, location: "Sala X" }));
        expect(headers.get("Content-Type")).toBe("application/json");
    });

    it("aceita um Headers já montado pelo chamador", async () => {
        mockCookies.mockResolvedValue(cookieStore("jwt-123"));

        await apiFetch("/rooms", {
            headers: new Headers({ "X-Custom": "abc" }),
        });

        const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        const headers = init.headers as Headers;
        expect(headers.get("X-Custom")).toBe("abc");
        expect(headers.get("Authorization")).toBe("Bearer jwt-123");
    });

    it("sobrescreve o Accept do chamador com o Accept padrão do BFF", async () => {
        mockCookies.mockResolvedValue(cookieStore("jwt-123"));

        await apiFetch("/rooms", {
            headers: { Accept: "text/plain" },
        });

        const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect((init.headers as Headers).get("Accept")).toBe(
            "application/json, application/problem+json"
        );
    });

    it("sempre força cache: no-store mesmo se o chamador informar outro valor", async () => {
        mockCookies.mockResolvedValue(cookieStore("jwt-123"));

        await apiFetch("/rooms", { cache: "force-cache" });

        const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect(init.cache).toBe("no-store");
    });
});
