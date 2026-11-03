/**
 * @jest-environment node
 */

/**
 * Testes de integração para Route Handlers BFF de Reservas:
 * - POST /api/reservas/salas
 * - POST /api/reservas/dispositivos
 * - DELETE /api/reservas/[tipo]/[id]
 */

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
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

import { POST as postSalas } from "@/app/api/reservas/salas/route";
import { POST as postDispositivos } from "@/app/api/reservas/dispositivos/route";
import { DELETE as deleteReserva } from "@/app/api/reservas/[tipo]/[id]/route";
import { apiFetch } from "@/lib/api";

const mockApiFetch = apiFetch as jest.Mock;

function makePostRequest(url: string, body: unknown) {
    return new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. POST /api/reservas/salas
// ===========================================================================
describe("POST /api/reservas/salas", () => {
    const payloadValido = {
        salaId: "room-101",
        data: "2026-06-15",
        horaInicio: "08:00",
        horaFim: "10:00",
        justificativa: "Planejamento Estratégico",
    };

    it("retorna 400 se o corpo não for JSON válido", async () => {
        const req = makePostRequest("http://localhost/api/reservas/salas", "invalido");
        const res = await postSalas(req);

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.title).toBe("Requisição inválida");
    });

    it("converte o payload para o contrato do backend e encaminha para /reserves", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ id: "res-new-1", status: "PENDING" }), {
                status: 201,
                headers: { "Content-Type": "application/json" },
            })
        );

        const req = makePostRequest("http://localhost/api/reservas/salas", payloadValido);
        const res = await postSalas(req);

        expect(res.status).toBe(201);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves",
            expect.objectContaining({
                method: "POST",
                headers: { "Content-Type": "application/json" },
            })
        );

        const bodyEnviado = JSON.parse((mockApiFetch.mock.calls[0][1] as RequestInit).body as string);
        expect(bodyEnviado.roomId).toBe("room-101");
        expect(bodyEnviado.purpose).toBe("Planejamento Estratégico");
        expect(bodyEnviado.startAt).toContain("2026-06-15");
        expect(bodyEnviado.endAt).toContain("2026-06-15");
    });

    it("repassa status e erros retornados pelo backend (ex.: 409 Conflito)", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Conflito", status: 409, detail: "Sala já reservada neste horário." }),
                { status: 409, headers: { "Content-Type": "application/problem+json" } }
            )
        );

        const req = makePostRequest("http://localhost/api/reservas/salas", payloadValido);
        const res = await postSalas(req);

        expect(res.status).toBe(409);
        const body = await res.json();
        expect(body.detail).toBe("Sala já reservada neste horário.");
    });
});

// ===========================================================================
// 2. POST /api/reservas/dispositivos
// ===========================================================================
describe("POST /api/reservas/dispositivos", () => {
    const payloadValido = {
        tipo: "NOTEBOOK",
        quantidade: 4,
        data: "2026-06-15",
        horaInicio: "14:00",
        horaFim: "17:00",
        justificativa: "Treinamento Operacional",
    };

    it("retorna 400 se o corpo não for JSON válido", async () => {
        const req = makePostRequest("http://localhost/api/reservas/dispositivos", "{invalido");
        const res = await postDispositivos(req);

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.title).toBe("Requisição inválida");
    });

    it("retorna 400 se o tipo de dispositivo for inválido", async () => {
        const req = makePostRequest("http://localhost/api/reservas/dispositivos", {
            ...payloadValido,
            tipo: "TIPO_INEXISTENTE",
        });
        const res = await postDispositivos(req);

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.detail).toBe("Tipo de dispositivo inválido.");
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("encaminha reserva de dispositivo com sucesso para /reserves", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ id: "res-dev-1", status: "PENDING" }), {
                status: 201,
                headers: { "Content-Type": "application/json" },
            })
        );

        const req = makePostRequest("http://localhost/api/reservas/dispositivos", payloadValido);
        const res = await postDispositivos(req);

        expect(res.status).toBe(201);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves",
            expect.objectContaining({ method: "POST" })
        );

        const bodyEnviado = JSON.parse((mockApiFetch.mock.calls[0][1] as RequestInit).body as string);
        expect(bodyEnviado.deviceCategory).toBe("NOTEBOOK");
        expect(bodyEnviado.quantity).toBe(4);
        expect(bodyEnviado.purpose).toBe("Treinamento Operacional");
    });
});

// ===========================================================================
// 3. DELETE /api/reservas/[tipo]/[id]
// ===========================================================================
describe("DELETE /api/reservas/[tipo]/[id]", () => {
    it("retorna 400 se o segmento 'tipo' for desconhecido", async () => {
        const req = new Request("http://localhost/api/reservas/invalido/123", { method: "DELETE" });
        const res = await deleteReserva(req, {
            params: Promise.resolve({ tipo: "tipo-invalido", id: "123" }),
        });

        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.title).toBe("Tipo de reserva inválido.");
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("encaminha DELETE para /reservas/salas/:id e retorna 204 quando bem sucedido", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const req = new Request("http://localhost/api/reservas/salas/res-sala-1", { method: "DELETE" });
        const res = await deleteReserva(req, {
            params: Promise.resolve({ tipo: "salas", id: "res-sala-1" }),
        });

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reservas/salas/res-sala-1",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("encaminha DELETE para /reservas/notebooks/:id e retorna 204", async () => {
        mockApiFetch.mockResolvedValue(new Response(null, { status: 204 }));

        const req = new Request("http://localhost/api/reservas/notebooks/res-dev-2", { method: "DELETE" });
        const res = await deleteReserva(req, {
            params: Promise.resolve({ tipo: "notebooks", id: "res-dev-2" }),
        });

        expect(res.status).toBe(204);
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reservas/notebooks/res-dev-2",
            expect.objectContaining({ method: "DELETE" })
        );
    });

    it("repassa erros do backend (ex.: 404 Não Encontrado)", async () => {
        mockApiFetch.mockResolvedValue(
            new Response(
                JSON.stringify({ title: "Não Encontrado", status: 404, detail: "Reserva não localizada." }),
                { status: 404, headers: { "Content-Type": "application/problem+json" } }
            )
        );

        const req = new Request("http://localhost/api/reservas/salas/inexistente", { method: "DELETE" });
        const res = await deleteReserva(req, {
            params: Promise.resolve({ tipo: "salas", id: "inexistente" }),
        });

        expect(res.status).toBe(404);
        const body = await res.json();
        expect(body.detail).toBe("Reserva não localizada.");
    });
});
