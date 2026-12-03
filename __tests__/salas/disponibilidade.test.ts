/**
 * Testes unitários para consultarSalasDisponiveis()
 * (src/features/reservas/disponibilidade.ts):
 * - Montagem dos parâmetros startAt/endAt a partir de data + horários
 * - Mapeamento de { id, location } para SalaOpcao { id, nome }
 * - Retorno null em falha de HTTP/rede e AbortError quando cancelado
 */
import { consultarSalasDisponiveis } from "@/features/reservas/disponibilidade";

function fakeResponse(body: string, init?: { status?: number }) {
    const status = init?.status ?? 200;
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. REQUISIÇÃO E MAPEAMENTO
// ===========================================================================
describe("consultarSalasDisponiveis() — Requisição e mapeamento", () => {
    it("consulta o BFF com startAt/endAt do período e mapeia location para nome", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify([
                    { id: "101", location: "Sala de Reunião A" },
                    { id: "102", location: "Auditório" },
                ])
            )
        );

        const salas = await consultarSalasDisponiveis(
            "2026-06-15",
            "08:00",
            "10:00"
        );

        expect(salas).toEqual([
            { id: "101", nome: "Sala de Reunião A" },
            { id: "102", nome: "Auditório" },
        ]);

        const url = new URL(mockFetch.mock.calls[0][0] as string, "http://localhost");
        expect(url.pathname).toBe("/api/reservas/salas/disponiveis");
        expect(url.searchParams.get("startAt")).toBe(
            new Date("2026-06-15T08:00:00-03:00").toISOString()
        );
        expect(url.searchParams.get("endAt")).toBe(
            new Date("2026-06-15T10:00:00-03:00").toISOString()
        );
    });

    it("repassa o AbortSignal para o fetch", async () => {
        const controller = new AbortController();
        mockFetch.mockResolvedValue(fakeResponse("[]"));

        await consultarSalasDisponiveis(
            "2026-06-15",
            "08:00",
            "10:00",
            controller.signal
        );

        expect(mockFetch).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({ signal: controller.signal })
        );
    });

    it("retorna lista vazia quando não há salas disponíveis", async () => {
        mockFetch.mockResolvedValue(fakeResponse("[]"));

        await expect(
            consultarSalasDisponiveis("2026-06-15", "08:00", "10:00")
        ).resolves.toEqual([]);
    });
});

// ===========================================================================
// 2. FALHAS
// ===========================================================================
describe("consultarSalasDisponiveis() — Falhas", () => {
    it("retorna null quando a resposta HTTP não é ok", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(JSON.stringify({ detail: "Erro" }), { status: 500 })
        );

        await expect(
            consultarSalasDisponiveis("2026-06-15", "08:00", "10:00")
        ).resolves.toBeNull();
    });

    it("retorna null quando o fetch lança erro de rede", async () => {
        mockFetch.mockRejectedValue(new Error("network down"));

        await expect(
            consultarSalasDisponiveis("2026-06-15", "08:00", "10:00")
        ).resolves.toBeNull();
    });

    it("relança AbortError quando a requisição foi cancelada", async () => {
        const controller = new AbortController();
        controller.abort();
        mockFetch.mockRejectedValue(new Error("aborted"));

        await expect(
            consultarSalasDisponiveis(
                "2026-06-15",
                "08:00",
                "10:00",
                controller.signal
            )
        ).rejects.toMatchObject({ name: "AbortError" });
    });
});
