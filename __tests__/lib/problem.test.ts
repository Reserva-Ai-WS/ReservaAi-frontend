/**
 * Testes unitários para src/lib/problem.ts:
 * - lerProblema(): leitura de application/problem+json
 * - lerProblema(): fallback para {} quando o corpo não é JSON
 * - mensagemDe(): precedência detail > title > message > mensagem padrão
 * - exigirOk(): resolve em 2xx e lança ApiError com status e problema nas demais respostas
 */
import { ApiError, exigirOk, lerProblema, mensagemDe, normalizarProblema, type ProblemDetails } from "@/lib/problem";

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

describe("normalizarProblema() — erros de validação do back", () => {
    it("separa a mensagem do back em erros por campo", () => {
        const problema = normalizarProblema({
            error: "Requisição inválida!",
            message: "purpose: A finalidade da reserva é obrigatória; endAt: A data e hora de término são obrigatórias",
        });

        expect(problema.errors).toEqual([
            { field: "purpose", message: "A finalidade da reserva é obrigatória" },
            { field: "endAt", message: "A data e hora de término são obrigatórias" },
        ]);
        expect(problema.detail).toBe(
            "A finalidade da reserva é obrigatória A data e hora de término são obrigatórias",
        );
    });

    it("aceita campos de lista, como serialNumbers[0]", () => {
        expect(
            normalizarProblema({
                error: "Requisição inválida!",
                message: "serialNumbers[0]: O número de série deve ter exatamente 5 números!",
            }).errors,
        ).toEqual([{ field: "serialNumbers[0]", message: "O número de série deve ter exatamente 5 números!" }]);
    });

    it("não altera erros que não são de validação", () => {
        const problema = { error: "Conflito!", message: "Já existe um usuário com esse e-mail." };
        expect(normalizarProblema(problema)).toBe(problema);
    });

    it("não altera quando a mensagem não está no formato campo: mensagem", () => {
        const problema = { error: "Requisição inválida!", message: "O corpo da requisição é inválido." };
        expect(normalizarProblema(problema)).toBe(problema);
    });

    it("usa a lista de erros enviada pelo back e monta a mensagem sem o nome dos campos", () => {
        expect(
            normalizarProblema({
                error: "Requisição inválida!",
                message: "email: O email informado é inválido",
                errors: [{ field: "email", message: "O email informado é inválido" }],
            }),
        ).toMatchObject({
            errors: [{ field: "email", message: "O email informado é inválido" }],
            detail: "O email informado é inválido",
        });
    });

    it("é aplicada por lerProblema()", async () => {
        const res = {
            json: async () => ({ error: "Requisição inválida!", message: "email: O email informado é inválido" }),
        } as unknown as Response;

        await expect(lerProblema(res)).resolves.toMatchObject({
            errors: [{ field: "email", message: "O email informado é inválido" }],
            detail: "O email informado é inválido",
        });
    });
});
