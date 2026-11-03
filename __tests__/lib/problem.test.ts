/**
 * Testes unitários para src/lib/problem.ts:
 * - lerProblema(): leitura de application/problem+json
 * - lerProblema(): fallback para {} quando o corpo não é JSON
 * - mensagemDe(): precedência detail > title > message > mensagem padrão
 */
import { lerProblema, mensagemDe, type ProblemDetails } from "@/lib/problem";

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
