/**
 * Testes unitários para validar(), errosDoProblema(), validarUnicidade() e errosDoConflito()
 * em features/usuarios/utils.ts
 * Cobertura: CA-02, CA-03 (validações client-side)
 */
import { validar, errosDoProblema, errosDoConflito, validarUnicidade } from "@/features/usuarios/utils";
import type { NovoUsuario, Usuario } from "@/features/usuarios/types";
import { ApiError, type ProblemDetails } from "@/lib/problem";

const dadosValidos: NovoUsuario = {
    name: "Maria da Silva",
    registration: "12345",
    email: "maria@weg.net",
    role: "WEG",
};

// ---------------------------------------------------------------------------
// validar()
// ---------------------------------------------------------------------------
describe("validar()", () => {
    it("retorna objeto vazio quando todos os campos são válidos", () => {
        expect(validar(dadosValidos)).toEqual({});
    });

    // CA-03 — campos obrigatórios em branco
    it("exige nome completo", () => {
        const erros = validar({ ...dadosValidos, name: "   " });
        expect(erros.name).toBeDefined();
    });

    it("exige número de cadastro", () => {
        const erros = validar({ ...dadosValidos, registration: "" });
        expect(erros.registration).toBeDefined();
    });

    it("exige que o número de cadastro tenha exatamente 5 dígitos", () => {
        expect(validar({ ...dadosValidos, registration: "123" }).registration).toBeDefined();
        expect(validar({ ...dadosValidos, registration: "123456" }).registration).toBeDefined();
    });

    it("aceita número de cadastro com 5 dígitos", () => {
        expect(validar({ ...dadosValidos, registration: "00001" }).registration).toBeUndefined();
    });

    it("exige perfil de acesso (role)", () => {
        const erros = validar({ ...dadosValidos, role: "" });
        expect(erros.role).toBeDefined();
    });

    it("exige e-mail", () => {
        const erros = validar({ ...dadosValidos, email: "" });
        expect(erros.email).toBeDefined();
    });

    // CA-03 — e-mail em formato inválido
    it("rejeita e-mail em formato inválido", () => {
        expect(validar({ ...dadosValidos, email: "nao-e-email" }).email).toBeDefined();
        expect(validar({ ...dadosValidos, email: "sem@dominio" }).email).toBeDefined();
    });

    it("aceita e-mail válido", () => {
        expect(validar({ ...dadosValidos, email: "teste@empresa.com" }).email).toBeUndefined();
    });

    it("pode retornar múltiplos erros ao mesmo tempo", () => {
        const erros = validar({ name: "", registration: "", email: "", role: ""});
        expect(Object.keys(erros).length).toBeGreaterThan(1);
    });
});

// ---------------------------------------------------------------------------
// errosDoProblema() — mapeamento de erros RFC 7807 para campos do formulário
// ---------------------------------------------------------------------------
describe("errosDoProblema()", () => {
    it("mapeia erro de campo 'name' do backend para o campo 'name'", () => {
        const problema: ProblemDetails = {
            errors: [{ field: "name", message: "Nome é obrigatório" }],
        };
        expect(errosDoProblema(problema).name).toBe("Nome é obrigatório");
    });

    it("mapeia 'registration' do backend para o campo 'registration'", () => {
        const problema: ProblemDetails = {
            errors: [{ field: "registration", message: "Matrícula duplicada" }],
        };
        expect(errosDoProblema(problema).registration).toBe("Matrícula duplicada");
    });

    it("mapeia 'email' do backend para o campo 'email'", () => {
        const problema: ProblemDetails = {
            errors: [{ field: "email", message: "E-mail já cadastrado" }],
        };
        expect(errosDoProblema(problema).email).toBe("E-mail já cadastrado");
    });

    it("ignora campos desconhecidos do backend", () => {
        const problema: ProblemDetails = {
            errors: [{ field: "campoDesconhecido", message: "Erro desconhecido" }],
        };
        expect(Object.keys(errosDoProblema(problema))).toHaveLength(0);
    });

    it("retorna objeto vazio quando não há errors no problema", () => {
        const problema: ProblemDetails = { title: "Conflict", status: 409 };
        expect(errosDoProblema(problema)).toEqual({});
    });

    it("usa apenas a primeira mensagem de cada campo", () => {
        const problema: ProblemDetails = {
            errors: [
                { field: "email", message: "Primeira mensagem" },
                { field: "email", message: "Segunda mensagem" },
            ],
        };
        expect(errosDoProblema(problema).email).toBe("Primeira mensagem");
    });
});

// ---------------------------------------------------------------------------
// validarUnicidade() — matrícula e e-mail únicos (RN-41/42/46)
// ---------------------------------------------------------------------------
describe("validarUnicidade()", () => {
    const existentes: Usuario[] = [
        { id: "u1", name: "Carlos", registration: "54321", email: "Carlos@WEG.net", role: "WEG", createdAt: "" },
    ];

    it("não acusa nada quando matrícula e e-mail são novos", () => {
        expect(validarUnicidade(dadosValidos, existentes)).toEqual({});
    });

    it("acusa matrícula repetida", () => {
        expect(validarUnicidade({ ...dadosValidos, registration: "54321" }, existentes).registration)
            .toBe("Já existe um usuário com esta matrícula.");
    });

    it("acusa e-mail repetido ignorando maiúsculas e espaços", () => {
        expect(validarUnicidade({ ...dadosValidos, email: "  carlos@weg.NET " }, existentes).email)
            .toBe("Já existe um usuário com este e-mail.");
    });

    it("ignora o próprio usuário na edição", () => {
        expect(validarUnicidade({ registration: "54321", email: "carlos@weg.net" }, existentes, "u1")).toEqual({});
    });
});

// ---------------------------------------------------------------------------
// errosDoConflito() — 409 da API levado para o campo certo
// ---------------------------------------------------------------------------
describe("errosDoConflito()", () => {
    it("leva a mensagem de matrícula para o campo registration", () => {
        const erro = new ApiError("Matrícula já cadastrada.", 409, {});
        expect(errosDoConflito(erro)).toEqual({ registration: "Matrícula já cadastrada." });
    });

    it("leva a mensagem de e-mail para o campo email", () => {
        const erro = new ApiError("E-mail já cadastrado.", 409, {});
        expect(errosDoConflito(erro)).toEqual({ email: "E-mail já cadastrado." });
    });

    it("não mapeia 409 sem campo identificável", () => {
        expect(errosDoConflito(new ApiError("Conflito.", 409, {}))).toEqual({});
    });

    it("ignora erros que não são 409", () => {
        expect(errosDoConflito(new ApiError("E-mail inválido.", 400, {}))).toEqual({});
    });
});
