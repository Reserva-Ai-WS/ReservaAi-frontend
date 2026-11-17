/**
 * @jest-environment node
 */

/**
 * Testes para Route Handler:
 * PATCH /api/reservas/salas/[id]/aprovacao
 * - Repassa { stage, decision } para backend PATCH /reserves/room/{id}/approval
 * - Repassa rejectionReason para o backend ao recusar
 * - Trata resposta 204 No Content
 * - Retorna 400 quando o corpo não for JSON válido
 * - Codifica corretamente o ID na URL do backend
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

import { PATCH } from "@/app/api/reservas/salas/[id]/aprovacao/route";
import { apiFetch } from "@/lib/api";

const mockApiFetch = apiFetch as jest.Mock;

function makePatchRequest(url: string, body: unknown) {
    return new Request(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

function fakeBackendResponse(body: string, status = 200, contentType = "application/json") {
    return new Response(body ? body : null, {
        status,
        headers: { "Content-Type": contentType },
    });
}

describe("PATCH /api/reservas/salas/[id]/aprovacao", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("repassa stage e decision para o backend com status 204", async () => {
        mockApiFetch.mockResolvedValueOnce(fakeBackendResponse("", 204));

        const req = makePatchRequest("http://localhost/api/reservas/salas/sala-1/aprovacao", {
            stage: "WEG",
            decision: "APPROVED",
        });

        const res = await PATCH(req, { params: Promise.resolve({ id: "sala-1" }) });

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/room/sala-1/approval",
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ stage: "WEG", decision: "APPROVED" }),
            }
        );
        expect(res.status).toBe(204);
        expect(await res.text()).toBe("");
    });

    it("repassa rejectionReason para o backend ao recusar com rejectionReason", async () => {
        mockApiFetch.mockResolvedValueOnce(fakeBackendResponse("", 204));

        const req = makePatchRequest("http://localhost/api/reservas/salas/sala-1/aprovacao", {
            stage: "WEG",
            decision: "REJECTED",
            rejectionReason: "Sala em reforma",
        });

        const res = await PATCH(req, { params: Promise.resolve({ id: "sala-1" }) });

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/room/sala-1/approval",
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    stage: "WEG",
                    decision: "REJECTED",
                    rejectionReason: "Sala em reforma",
                }),
            }
        );
        expect(res.status).toBe(204);
    });

    it("repassa rejectionReason quando enviado como reason", async () => {
        mockApiFetch.mockResolvedValueOnce(fakeBackendResponse("", 204));

        const req = makePatchRequest("http://localhost/api/reservas/salas/sala-1/aprovacao", {
            stage: "WEG",
            decision: "REJECTED",
            reason: "Motivo alternativo",
        });

        const res = await PATCH(req, { params: Promise.resolve({ id: "sala-1" }) });

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/room/sala-1/approval",
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    stage: "WEG",
                    decision: "REJECTED",
                    rejectionReason: "Motivo alternativo",
                }),
            }
        );
        expect(res.status).toBe(204);
    });

    it("retorna 400 quando o corpo da requisição for JSON inválido", async () => {
        const req = new Request("http://localhost/api/reservas/salas/sala-1/aprovacao", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: "{ invalido: ",
        });

        const res = await PATCH(req, { params: Promise.resolve({ id: "sala-1" }) });

        expect(res.status).toBe(400);
        const data = await res.json();
        expect(data).toMatchObject({
            status: 400,
            title: "Requisição inválida",
            detail: "O corpo da requisição não é um JSON válido.",
        });
        expect(mockApiFetch).not.toHaveBeenCalled();
    });

    it("codifica o ID da sala na URL do backend", async () => {
        mockApiFetch.mockResolvedValueOnce(fakeBackendResponse("", 204));

        const req = makePatchRequest("http://localhost/api/reservas/salas/sala%201/aprovacao", {
            stage: "SENAI",
            decision: "APPROVED",
        });

        await PATCH(req, { params: Promise.resolve({ id: "sala 1" }) });

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/reserves/room/sala%201/approval",
            expect.anything()
        );
    });

    it("repassa status e erro do backend (RFC 7807)", async () => {
        const problem = JSON.stringify({
            title: "Conflito",
            detail: "Reserva já aprovada.",
            status: 409,
        });
        mockApiFetch.mockResolvedValueOnce(fakeBackendResponse(problem, 409, "application/problem+json"));

        const req = makePatchRequest("http://localhost/api/reservas/salas/sala-1/aprovacao", {
            stage: "WEG",
            decision: "APPROVED",
        });

        const res = await PATCH(req, { params: Promise.resolve({ id: "sala-1" }) });

        expect(res.status).toBe(409);
        expect(await res.json()).toMatchObject({
            title: "Conflito",
            detail: "Reserva já aprovada.",
            status: 409,
        });
    });
});
