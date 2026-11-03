/**
 * Testes unitários para validar() e errosDoProblema() em features/usuarios/utils.ts
 * Cobertura: CA-02, CA-03 (validações client-side)
 */
import { validar, errosDoProblema } from "@/features/usuarios/utils";
import type { NovoUsuario } from "@/features/usuarios/types";
import type { ProblemDetails } from "@/lib/problem";

const dadosValidos: NovoUsuario = {
    name: "Maria da Silva",
    registration: "12345",
    email: "maria@weg.net",
    role: "WEG",
    password: "Senha@123",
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

    it("exige senha provisória", () => {
        const erros = validar({ ...dadosValidos, password: "" });
        expect(erros.password).toBeDefined();
    });

    it("pode retornar múltiplos erros ao mesmo tempo", () => {
        const erros = validar({ name: "", registration: "", email: "", role: "", password: "" });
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

    // CA-03 — campo 'passwordHash' do backend vira 'password' no frontend
    it("mapeia 'passwordHash' do backend para o campo 'password'", () => {
        const problema: ProblemDetails = {
            errors: [{ field: "passwordHash", message: "Senha inválida" }],
        };
        expect(errosDoProblema(problema).password).toBe("Senha inválida");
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
