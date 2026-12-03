/** @jest-environment node */
import { POST } from "@/app/api/auth/login/route";

const fetchMock = jest.fn();
global.fetch = fetchMock as unknown as typeof fetch;

function req(headers: Record<string, string> = {}) {
    return new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers,
        body: JSON.stringify({ username: "a@b.com", password: "x" }),
    });
}

describe("POST /api/auth/login - limite de tentativas", () => {
    beforeEach(() => fetchMock.mockReset());

    it("repassa 429 com a mensagem e o Retry-After do back", async () => {
        fetchMock.mockResolvedValue(
            new Response(JSON.stringify({ message: "Muitas tentativas de acesso. Tente novamente em 15 minuto(s)." }), {
                status: 429,
                headers: { "Retry-After": "900" },
            }),
        );

        const res = await POST(req());

        expect(res.status).toBe(429);
        expect(res.headers.get("Retry-After")).toBe("900");
        expect(await res.json()).toEqual({
            error: "Muitas tentativas de acesso. Tente novamente em 15 minuto(s).",
            bloqueado: true,
        });
    });

    function ipEnviado() {
        const init = fetchMock.mock.calls[0][1] as RequestInit;
        return (init.headers as Record<string, string>)["X-Forwarded-For"];
    }

    it("usa o último IP do X-Forwarded-For, que é o adicionado pelo proxy", async () => {
        fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

        await POST(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.7" }));

        expect(ipEnviado()).toBe("203.0.113.7");
    });

    it("prefere o IP informado pela plataforma de hospedagem", async () => {
        fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

        await POST(req({ "x-forwarded-for": "1.2.3.4", "x-nf-client-connection-ip": "198.51.100.9" }));

        expect(ipEnviado()).toBe("198.51.100.9");
    });
});
