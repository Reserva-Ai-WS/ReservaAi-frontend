/**
 * Testes unitários para src/lib/problem.ts:
 * - lerProblema(): leitura de application/problem+json
 * - lerProblema(): fallback para {} quando o corpo não é JSON
 * - mensagemDe(): precedência detail > title > message > mensagem padrão
 * - exigirOk(): resolve em 2xx e lança ApiError com status e problema nas demais respostas
 */
import { ApiError, exigirOk, lerProblema, mensagemDe, type ProblemDetails } from "@/lib/problem";

function fakeResponse(json: () => Promise<unknown>) {
    return { json } as unknown as Response;
}

// ===========================================================================
// 1. lerProblema()
// ===========================================================================
describe("lerProblema() — Leitura do Problem Details", () => {
    it("retorna o problema completo, incluindo lista de erros de campo", async () => {
        const problema: ProblemDetails = {
            type: "about:blank",
            title: "Erro de validação",
            status: 400,
            detail: "Um ou mais campos são inválidos.",
            errors: [{ field: "purpose", message: "Finalidade muito curta." }],
        };

        const res = fakeResponse(async () => problema);

        await expect(lerProblema(res)).resolves.toEqual(problema);
    });

    it("retorna {} quando o corpo não é um JSON válido", async () => {
        const res = fakeResponse(async () => {
            throw new SyntaxError("Unexpected token");
        });

        await expect(lerProblema(res)).resolves.toEqual({});
    });

    it("retorna {} quando o corpo está vazio", async () => {
        const res = fakeResponse(async () => {
            throw new SyntaxError("Unexpected end of JSON input");
        });

        await expect(lerProblema(res)).resolves.toEqual({});
    });
});

// ===========================================================================
// 2. mensagemDe()
// ===========================================================================
describe("mensagemDe() — Precedência das mensagens", () => {
    it("prioriza detail", () => {
        expect(
            mensagemDe(
                { detail: "Detalhe", title: "Título", message: "Mensagem" },
                "Padrão"
            )
        ).toBe("Detalhe");
    });

    it("usa title quando não há detail", () => {
        expect(
            mensagemDe({ title: "Título", message: "Mensagem" }, "Padrão")
        ).toBe("Título");
    });

    it("usa message quando não há detail nem title", () => {
        expect(mensagemDe({ message: "Mensagem" }, "Padrão")).toBe("Mensagem");
    });

    it("usa a mensagem padrão quando o problema está vazio", () => {
        expect(mensagemDe({}, "Padrão")).toBe("Padrão");
    });

    it("respeita string vazia em detail (nullish, não falsy)", () => {
        expect(mensagemDe({ detail: "", title: "Título" }, "Padrão")).toBe("");
    });
});


// ===========================================================================
// 3. exigirOk() e ApiError
// ===========================================================================
describe("exigirOk() — Erros padronizados das chamadas à API", () => {
    function resposta(status: number, corpo?: unknown) {
        return {
            ok: status >= 200 && status < 300,
            status,
            json: async () => {
                if (corpo === undefined) throw new Error("sem corpo");
                return corpo;
            },
        } as unknown as Response;
    }

    it("resolve sem erro quando a resposta é 2xx", async () => {
        await expect(exigirOk(resposta(204), "Padrão")).resolves.toBeUndefined();
    });

    it("lança ApiError com a mensagem do problema, o status e o problema original", async () => {
        const problema = { title: "Conflito", detail: "Já existe.", status: 409 };

        const erro = await exigirOk(resposta(409, problema), "Padrão").catch((e) => e);

        expect(erro).toBeInstanceOf(ApiError);
        expect(erro.message).toBe("Já existe.");
        expect(erro.status).toBe(409);
        expect(erro.problema).toEqual(problema);
    });

    it("usa a mensagem padrão quando o corpo não é JSON", async () => {
        await expect(exigirOk(resposta(500), "Padrão")).rejects.toThrow("Padrão");
    });

    it("aceita uma função que escolhe a mensagem padrão pelo status", async () => {
        const porStatus = (status: number) => (status === 403 ? "Sem permissão." : "Falhou.");

        await expect(exigirOk(resposta(403), porStatus)).rejects.toThrow("Sem permissão.");
        await expect(exigirOk(resposta(500), porStatus)).rejects.toThrow("Falhou.");
    });
});
