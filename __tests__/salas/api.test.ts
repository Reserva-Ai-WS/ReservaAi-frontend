/**
 * Testes unitários para src/features/salas/api.ts:
 * - listarSalas(): GET /api/salas
 * - cadastrarSala(): POST /api/salas
 * - removerSala(): DELETE /api/salas/:id
 * - Tratamento de erros RFC 7807 (detail/title) e mensagens padrão
 */
import { cadastrarSala, listarSalas, removerSala } from "@/features/salas/api";
import type { RoomResponse } from "@/features/salas/types";

// Polyfill de Response para o jsdom
function fakeResponse(
    body: string,
    init?: { status?: number; ok?: boolean; contentType?: string }
) {
    const status = init?.status ?? 200;
    const ok = init?.ok ?? (status >= 200 && status < 300);
    return {
        ok,
        status,
        headers: {
            get: (name: string) =>
                name.toLowerCase() === "content-type"
                    ? init?.contentType ?? "application/json"
                    : null,
        },
        json: async () => (body ? JSON.parse(body) : {}),
        text: async () => body,
    };
}

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const sala: RoomResponse = {
    id: "room-101",
    capacity: 30,
    location: "Sala de Conectividade",
};

beforeEach(() => {
    jest.clearAllMocks();
});

// ===========================================================================
// 1. list()
// ===========================================================================
describe("listarSalas() — Listagem de salas", () => {
    it("faz GET em /api/salas sem cache e retorna a lista", async () => {
        mockFetch.mockResolvedValue(fakeResponse(JSON.stringify([sala])));

        await expect(listarSalas()).resolves.toEqual([sala]);
        expect(mockFetch).toHaveBeenCalledWith("/api/salas", { cache: "no-store" });
    });

    it("lança erro com o detail retornado pelo backend", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ title: "Erro", detail: "Falha ao consultar o catálogo." }),
                { status: 500 }
            )
        );

        await expect(listarSalas()).rejects.toThrow("Falha ao consultar o catálogo.");
    });

    it("usa a mensagem padrão quando o problema não traz detail/title/message", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 500 }));

        await expect(listarSalas()).rejects.toThrow("Não foi possível carregar as salas.");
    });

    it("aceita title como mensagem quando não há detail", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(JSON.stringify({ title: "Serviço indisponível" }), { status: 503 })
        );

        await expect(listarSalas()).rejects.toThrow("Serviço indisponível");
    });
});

// ===========================================================================
// 2. create()
// ===========================================================================
describe("cadastrarSala() — Cadastro de sala", () => {
    it("faz POST em /api/salas com capacity e location", async () => {
        mockFetch.mockResolvedValue(fakeResponse(JSON.stringify(sala), { status: 201 }));

        await expect(
            cadastrarSala({ capacity: 30, location: "Sala de Conectividade" })
        ).resolves.toEqual(sala);

        expect(mockFetch).toHaveBeenCalledWith(
            "/api/salas",
            expect.objectContaining({
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ capacity: 30, location: "Sala de Conectividade" }),
            })
        );
    });

    it("lança erro com o detail do backend quando o cadastro falha", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ detail: "Já existe uma sala com esse nome." }),
                { status: 409 }
            )
        );

        await expect(
            cadastrarSala({ capacity: 10, location: "Sala Duplicada" })
        ).rejects.toThrow("Já existe uma sala com esse nome.");
    });

    it("usa a mensagem padrão quando o problema não traz mensagem", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 400 }));

        await expect(
            cadastrarSala({ capacity: 10, location: "Sala X" })
        ).rejects.toThrow("Não foi possível cadastrar a sala.");
    });
});

// ===========================================================================
// 3. remove()
// ===========================================================================
describe("removerSala() — Remoção de sala", () => {
    it("faz DELETE em /api/salas/:id", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        await expect(removerSala("room-101")).resolves.toBeUndefined();
        expect(mockFetch).toHaveBeenCalledWith("/api/salas/room-101", {
            method: "DELETE",
        });
    });

    it("codifica o id antes de montar a URL", async () => {
        mockFetch.mockResolvedValue(fakeResponse("", { status: 204 }));

        await removerSala("sala 1/2");
        expect(mockFetch).toHaveBeenCalledWith("/api/salas/sala%201%2F2", {
            method: "DELETE",
        });
    });

    it("lança erro com o detail retornado pelo backend", async () => {
        mockFetch.mockResolvedValue(
            fakeResponse(
                JSON.stringify({ detail: "A sala possui reservas ativas." }),
                { status: 409 }
            )
        );

        await expect(removerSala("room-101")).rejects.toThrow(
            "A sala possui reservas ativas."
        );
    });

    it("usa a mensagem padrão quando o problema não traz mensagem", async () => {
        mockFetch.mockResolvedValue(fakeResponse("{}", { status: 404 }));

        await expect(removerSala("inexistente")).rejects.toThrow(
            "Não foi possível remover a sala."
        );
    });
});
