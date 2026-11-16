/**
 * @jest-environment node
 */

/**
 * BFF de recuperação de senha: repassa só os campos esperados e devolve { error } nas falhas.
 */
const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

import { POST as pedir } from "@/app/api/auth/forgot-password/route";
import { POST as verificar } from "@/app/api/auth/forgot-password/verify/route";
import { POST as redefinir } from "@/app/api/auth/forgot-password/reset/route";

const req = (body: unknown) => new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
    jest.clearAllMocks();
    process.env.API_URL = "http://back/api/v1";
});

it("forgot-password repassa só o username", async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
    const r = await pedir(req({ username: "a@b.com", extra: "x" }));
    expect(r.status).toBe(200);
    expect(mockFetch.mock.calls[0][0]).toBe("http://back/api/v1/auth/forgot-password");
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({ username: "a@b.com" });
});

it("verify repassa username e code", async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 200 });
    await verificar(req({ username: "a@b.com", code: "123456" }));
    expect(mockFetch.mock.calls[0][0]).toBe("http://back/api/v1/auth/forgot-password/verify");
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({ username: "a@b.com", code: "123456" });
});

it("reset devolve o erro do back com o mesmo status", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 400, json: async () => ({ message: "Código inválido ou expirado." }) });
    const r = await redefinir(req({ username: "a@b.com", code: "123456", newPassword: "abcdef" }));
    expect(r.status).toBe(400);
    expect((await r.json()).error).toBe("Código inválido ou expirado.");
});

it("400 para corpo inválido", async () => {
    const r = await pedir(new Request("http://localhost/x", { method: "POST", body: "{" }));
    expect(r.status).toBe(400);
});
