/**
 * @jest-environment node
 */

/**
 * BFF POST /api/auth/first-access e 428 do /api/auth/login
 */
const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

import { POST as firstAccess } from "@/app/api/auth/first-access/route";
import { POST as login } from "@/app/api/auth/login/route";

const req = (body: unknown) =>
    new Request("http://localhost/api/x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
    jest.clearAllMocks();
    process.env.API_URL = "http://back/api/v1";
});

describe("POST /api/auth/first-access", () => {
    it("encaminha ao back e copia os cookies no sucesso", async () => {
        const headers = new Headers();
        headers.append("set-cookie", "token=abc; Path=/");
        mockFetch.mockResolvedValue({ ok: true, status: 200, headers });
        const r = await firstAccess(req({ username: "10001", temporaryPassword: "a", newPassword: "bbbbbb" }));
        expect(r.status).toBe(200);
        expect(r.headers.get("set-cookie")).toContain("token=abc");
        expect(mockFetch.mock.calls[0][0]).toBe("http://back/api/v1/auth/first-access");
    });

    it("repassa o status e a mensagem do back em caso de erro", async () => {
        mockFetch.mockResolvedValue({
            ok: false, status: 400, headers: new Headers(),
            json: async () => ({ message: "newPassword: tamanho inválido" }),
        });
        const r = await firstAccess(req({ username: "1", temporaryPassword: "a", newPassword: "b" }));
        expect(r.status).toBe(400);
        expect((await r.json()).error).toBe("tamanho inválido");
    });

    it("400 para corpo inválido", async () => {
        const r = await firstAccess(new Request("http://localhost/x", { method: "POST", body: "{" }));
        expect(r.status).toBe(400);
    });
});

describe("POST /api/auth/login com senha provisória", () => {
    it("devolve 428", async () => {
        mockFetch.mockResolvedValue({ ok: false, status: 428, headers: new Headers() });
        const r = await login(req({ username: "1", password: "x" }));
        expect(r.status).toBe(428);
    });
});
