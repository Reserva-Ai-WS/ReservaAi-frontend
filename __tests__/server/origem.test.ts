/**
 * @jest-environment node
 */

/**
 * Testes unitários para src/server/origem.ts:
 * - Usa o cabeçalho Origin quando existe
 * - Sem Origin, monta o endereço com host e protocolo (inclusive atrás de proxy)
 * - Fora de uma requisição, não envia nada
 */
jest.mock("next/headers", () => ({
    headers: jest.fn(),
}));

import { cabecalhoDeOrigem, origemDoNavegador } from "@/server/origem";
import { headers } from "next/headers";

const mockHeaders = headers as jest.Mock;

function cabecalhos(valores: Record<string, string>) {
    return { get: (nome: string) => valores[nome.toLowerCase()] ?? null };
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe("origemDoNavegador()", () => {
    it("prefere o cabeçalho Origin", async () => {
        mockHeaders.mockResolvedValue(cabecalhos({ origin: "http://localhost:3001", host: "outro:1" }));

        await expect(origemDoNavegador()).resolves.toBe("http://localhost:3001");
    });

    it("usa http quando o host é localhost e não há Origin", async () => {
        mockHeaders.mockResolvedValue(cabecalhos({ host: "localhost:3001" }));

        await expect(origemDoNavegador()).resolves.toBe("http://localhost:3001");
    });

    it("usa https para um host que não é localhost", async () => {
        mockHeaders.mockResolvedValue(cabecalhos({ host: "app.viniciuszick.com.br" }));

        await expect(origemDoNavegador()).resolves.toBe("https://app.viniciuszick.com.br");
    });

    it("respeita x-forwarded-host e x-forwarded-proto atrás de proxy", async () => {
        mockHeaders.mockResolvedValue(
            cabecalhos({ host: "interno:8787", "x-forwarded-host": "app.viniciuszick.com.br", "x-forwarded-proto": "https" }),
        );

        await expect(origemDoNavegador()).resolves.toBe("https://app.viniciuszick.com.br");
    });

    it("devolve vazio quando não há host", async () => {
        mockHeaders.mockResolvedValue(cabecalhos({}));

        await expect(origemDoNavegador()).resolves.toBe("");
    });

    it("devolve vazio fora de uma requisição (headers() lança erro)", async () => {
        mockHeaders.mockRejectedValue(new Error("`headers` was called outside a request scope."));

        await expect(origemDoNavegador()).resolves.toBe("");
    });
});

describe("cabecalhoDeOrigem()", () => {
    it("devolve X-App-Origin quando há origem", async () => {
        mockHeaders.mockResolvedValue(cabecalhos({ origin: "http://localhost:3001" }));

        await expect(cabecalhoDeOrigem()).resolves.toEqual({ "X-App-Origin": "http://localhost:3001" });
    });

    it("devolve objeto vazio quando não há origem", async () => {
        mockHeaders.mockRejectedValue(new Error("fora da requisição"));

        await expect(cabecalhoDeOrigem()).resolves.toEqual({});
    });
});
