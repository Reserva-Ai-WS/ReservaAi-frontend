/**
 * Testes unitários para src/features/reservas/buscarMinhasReservas.ts:
 * - paraReserva(): conversão da resposta do backend
 * - Dedução do tipo (sala x dispositivo) e nome exibido
 * - Mapa de status e valores padrão
 * - buscarMinhasReservas(): sessão, URL/headers, lista e erros
 */
type Modulo = typeof import("@/features/reservas/buscarMinhasReservas");

let paraReserva: Modulo["paraReserva"];
let buscarMinhasReservas: Modulo["buscarMinhasReservas"];

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

function fakeResponse(body: unknown, init?: { ok?: boolean; status?: number; jsonError?: boolean }) {
    const ok = init?.ok ?? true;
    return {
        ok,
        status: init?.status ?? (ok ? 200 : 500),
        json: async () => {
            if (init?.jsonError) throw new SyntaxError("Unexpected token");
            return body;
        },
        text: async () => JSON.stringify(body),
    };
}

beforeAll(async () => {
    process.env.API_URL = "http://backend.test/api/v1";
    const mod = await import("@/features/reservas/buscarMinhasReservas");
    paraReserva = mod.paraReserva;
    buscarMinhasReservas = mod.buscarMinhasReservas;
});

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. NORMALIZAÇÃO (paraReserva)
// ===========================================================================
describe("paraReserva() — Salas", () => {
    it("converte a resposta do back em reserva de sala", () => {
        expect(
            paraReserva({
                id: "r1",
                roomId: "sala-1",
                roomName: "Sala de Reunião A",
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
                status: "APPROVED",
                purpose: "Aula prática",
                createdAt: "2026-06-10T12:00:00.000Z",
            })
        ).toEqual({
            id: "r1",
            tipo: "SALA",
            nome: "Sala de Reunião A",
            item: "Sala de Reunião A",
            quantidade: null,
            inicio: "2026-06-15T11:00:00.000Z",
            fim: "2026-06-15T13:00:00.000Z",
            status: "APROVADA",
            finalidade: "Aula prática",
            motivoRecusa: null,
            solicitadaEm: "2026-06-10T12:00:00.000Z",
        });
    });

    it("usa 'Sala' quando o back não informa o nome da sala", () => {
        expect(
            paraReserva({
                id: "r4",
                roomId: "sala-1",
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
            })?.nome
        ).toBe("Sala");
    });

    it("nunca define quantidade para sala", () => {
        expect(
            paraReserva({
                id: "r1",
                roomId: "sala-1",
                quantity: 5,
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
            })?.quantidade
        ).toBeNull();
    });
});

describe("paraReserva() — Dispositivos", () => {
    it.each([
        ["TABLET", "Tablet"],
        ["NOTEBOOK", "Notebook"],
        ["HEADPHONE", "Fone de Ouvido"],
    ])("mapeia %s para o rótulo %s", (categoria, rotulo) => {
        const reserva = paraReserva({
            id: "d1",
            deviceCategory: categoria,
            quantity: 2,
            startAt: "2026-06-15T11:00:00.000Z",
            endAt: "2026-06-15T13:00:00.000Z",
        });

        expect(reserva?.tipo).toBe(categoria);
        expect(reserva?.nome).toBe(rotulo);
        expect(reserva?.item).toBe(rotulo);
        expect(reserva?.quantidade).toBe(2);
    });

    it("assume quantidade 1 quando o backend não informa", () => {
        expect(
            paraReserva({
                id: "d1",
                deviceCategory: "TABLET",
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
            })?.quantidade
        ).toBe(1);
    });

    it("ignora quantidade que não é número", () => {
        expect(
            paraReserva({
                id: "d1",
                deviceCategory: "TABLET",
                quantity: "3",
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
            })?.quantidade
        ).toBe(1);
    });
});

describe("paraReserva() — Status, motivo e descarte", () => {
    it.each([
        ["PENDING_SENAI", "PENDENTE"],
        ["PENDING_WEG", "PENDENTE"],
        ["APPROVED", "APROVADA"],
        ["COMPLETED", "APROVADA"],
        ["REJECTED", "RECUSADA"],
        ["CANCELLED", "CANCELADA"],
        ["DESCONHECIDO", "PENDENTE"],
    ])("converte o status %s em %s", (origem, esperado) => {
        const reserva = paraReserva({
            id: "r1",
            roomId: "sala-1",
            status: origem,
            startAt: "2026-06-15T11:00:00.000Z",
            endAt: "2026-06-15T13:00:00.000Z",
        });

        expect(reserva?.status).toBe(esperado);
    });

    it("lê o motivo da recusa em rejectionReason", () => {
        expect(
            paraReserva({
                id: "r1",
                roomId: "sala-1",
                status: "REJECTED",
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
                rejectionReason: "Sala em manutenção.",
            })?.motivoRecusa
        ).toBe("Sala em manutenção.");
    });

    it("usa o início como data da solicitação quando não há createdAt", () => {
        const inicio = "2026-06-15T11:00:00.000Z";
        expect(
            paraReserva({
                id: "r1",
                roomId: "sala-1",
                startAt: inicio,
                endAt: "2026-06-15T13:00:00.000Z",
            })?.solicitadaEm
        ).toBe(inicio);
    });

    it.each<[Record<string, unknown>]>([
        [{ roomId: "sala-1", startAt: "x", endAt: "y" }],
        [{ id: "r1", startAt: "x", endAt: "y" }],
        [{ id: "r1", roomId: "sala-1", endAt: "y" }],
        [{ id: "r1", roomId: "sala-1", startAt: "x" }],
        [{ id: "r1", deviceCategory: "PROJETOR", startAt: "x", endAt: "y" }],
    ])("retorna null para registro inválido (%#)", (bruto) => {
        expect(paraReserva(bruto)).toBeNull();
    });

    it("retorna null quando o id é null", () => {
        expect(
            paraReserva({
                id: null,
                roomId: "sala-1",
                startAt: "2026-06-15T11:00:00.000Z",
                endAt: "2026-06-15T13:00:00.000Z",
            })
        ).toBeNull();
    });
});

// ===========================================================================
// 2. BUSCA (buscarMinhasReservas)
// ===========================================================================
describe("buscarMinhasReservas() — Sessão e requisição", () => {
    it("devolve erro de sessão sem chamar o backend quando não há token", async () => {
        await expect(buscarMinhasReservas(undefined)).resolves.toEqual({
            reservas: [],
            erro: "Sua sessão expirou. Entre novamente para continuar.",
        });
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("chama my-reservations com Bearer, Accept e no-store", async () => {
        mockFetch.mockResolvedValue(fakeResponse([]));

        await buscarMinhasReservas("jwt-123");

        expect(mockFetch).toHaveBeenCalledWith(
            "http://backend.test/api/v1/reserves/my-reservations",
            {
                headers: {
                    Authorization: "Bearer jwt-123",
                    Accept: "application/json",
                },
                cache: "no-store",
            }
        );
    });
});

describe("buscarMinhasReservas() — Resposta", () => {
    const sala = {
        id: "r1",
        roomId: "sala-1",
        roomName: "Sala A",
        startAt: "2026-06-15T11:00:00.000Z",
        endAt: "2026-06-15T13:00:00.000Z",
    };
    const notebook = {
        id: "d1",
        deviceCategory: "NOTEBOOK",
        startAt: "2026-06-20T11:00:00.000Z",
        endAt: "2026-06-20T13:00:00.000Z",
    };

    it("normaliza, ordena por início decrescente e descarta inválidos", async () => {
        mockFetch.mockResolvedValue(fakeResponse([sala, notebook, { id: "invalido" }]));

        const { reservas, erro } = await buscarMinhasReservas("jwt-123");

        expect(erro).toBeNull();
        expect(reservas.map((r) => r.id)).toEqual(["d1", "r1"]);
    });

    it("devolve lista vazia quando o back não responde uma lista", async () => {
        mockFetch.mockResolvedValue(fakeResponse({}));

        await expect(buscarMinhasReservas("jwt-123")).resolves.toEqual({
            reservas: [],
            erro: null,
        });
    });

    it("usa o detail do problema quando o backend responde erro", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse({ detail: "Perfil sem acesso." }, { ok: false, status: 403 })
        );

        await expect(buscarMinhasReservas("jwt-123")).resolves.toEqual({
            reservas: [],
            erro: "Perfil sem acesso.",
        });
    });

    it("usa a mensagem padrão quando o problema não tem detalhe", async () => {
        mockFetch.mockResolvedValue(fakeResponse({}, { ok: false, status: 500 }));

        await expect(buscarMinhasReservas("jwt-123")).resolves.toEqual({
            reservas: [],
            erro: "Não foi possível carregar suas reservas.",
        });
    });

    it("devolve erro de conexão quando o corpo não é JSON", async () => {
        mockFetch.mockResolvedValue(fakeResponse(null, { jsonError: true }));

        await expect(buscarMinhasReservas("jwt-123")).resolves.toEqual({
            reservas: [],
            erro: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
        });
    });

    it("devolve erro de conexão quando o fetch falha", async () => {
        mockFetch.mockRejectedValue(new TypeError("Failed to fetch"));

        await expect(buscarMinhasReservas("jwt-123")).resolves.toEqual({
            reservas: [],
            erro: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
        });
    });
});
