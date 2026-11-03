/**
 * @jest-environment node
 */

/**
 * Testes de integração para o Route Handler POST /api/usuarios
 * Cobertura: CA-02 (sucesso), CA-03 (duplicado/inválido), RN-01 (apenas ADMIN)
 */

// ---------------------------------------------------------------------------
// Mocks — devem vir antes dos imports do código-alvo
// ---------------------------------------------------------------------------
jest.mock("next/headers", () => ({
    cookies: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
    apiFetch: jest.fn(),
}));

jest.mock("next/server", () => {
    // NextResponse simples que funciona como o real para fins de teste.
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

import { POST, DELETE } from "@/app/api/usuarios/route";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";

const mockCookies = cookies as jest.Mock;
const mockApiFetch = apiFetch as jest.Mock;

/** Cria uma ReadonlyRequestCookies simulada com `role` e/ou `token`. */
function fakeCookieStore(role?: string) {
    return {
        get: (name: string) => {
            if (name === "role") return role ? { value: role } : undefined;
            if (name === "token") return { value: "fake-token" };
            return undefined;
        },
    };
}

/** Cria um Request com corpo JSON. */
function makeRequest(body: Record<string, string>) {
    return new Request("http://localhost/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

const dadosValidos = {
    name: "Maria da Silva",
    registration: "12345",
    email: "maria@weg.net",
    role: "WEG",
    password: "Senha@123",
};

beforeEach(() => {
    jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// RN-01 — Somente ADMIN pode cadastrar
// ---------------------------------------------------------------------------
describe("POST /api/usuarios — controle de acesso (RN-01)", () => {
    it("retorna 403 quando não há cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(403);

        const body = await res.json();
        expect(body.title).toBe("Acesso negado");
    });

    it("retorna 403 quando role é 'WEG'", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(403);
    });

    it("retorna 403 quando role é 'MANAGEMENT'", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(403);
    });

    it("retorna 403 quando role é 'SENAI'", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("SENAI"));

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(403);
    });
});

// ---------------------------------------------------------------------------
// CA-02 — Submissão com sucesso
// ---------------------------------------------------------------------------
describe("POST /api/usuarios — cadastro com sucesso (CA-02)", () => {
    it("encaminha os dados ao backend e retorna 201", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ id: "uuid-1", ...dadosValidos }), {
                status: 201,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(201);

        // verifica que apiFetch foi chamado com o endpoint correto
        expect(mockApiFetch).toHaveBeenCalledWith(
            "/usuarios/register",
            expect.objectContaining({
                method: "POST",
                body: expect.stringContaining("maria@weg.net"),
            })
        );
    });

    it("mapeia o campo 'password' do front para 'passwordHash' no backend", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        mockApiFetch.mockResolvedValue(
            new Response("{}", { status: 201, headers: { "Content-Type": "application/json" } })
        );

        await POST(makeRequest(dadosValidos));

        const bodyEnviado = JSON.parse((mockApiFetch.mock.calls[0][1] as RequestInit).body as string);
        expect(bodyEnviado.passwordHash).toBe(dadosValidos.password);
        expect(bodyEnviado.password).toBeUndefined();
    });

    it("encaminha todos os campos esperados ao backend", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        mockApiFetch.mockResolvedValue(
            new Response("{}", { status: 201, headers: { "Content-Type": "application/json" } })
        );

        await POST(makeRequest(dadosValidos));

        const bodyEnviado = JSON.parse((mockApiFetch.mock.calls[0][1] as RequestInit).body as string);
        expect(bodyEnviado).toEqual({
            registration: "12345",
            name: "Maria da Silva",
            email: "maria@weg.net",
            role: "WEG",
            passwordHash: "Senha@123",
        });
    });
});

// ---------------------------------------------------------------------------
// CA-03 — Erros da API (400 / 409)
// ---------------------------------------------------------------------------
describe("POST /api/usuarios — erros da API (CA-03)", () => {
    it("repassa o status 400 do backend ao cliente", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        const problemBody = JSON.stringify({
            title: "Dados inválidos",
            status: 400,
            errors: [{ field: "email", message: "E-mail inválido" }],
        });
        mockApiFetch.mockResolvedValue(
            new Response(problemBody, {
                status: 400,
                headers: { "Content-Type": "application/problem+json" },
            })
        );

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(400);

        const body = await res.json();
        expect(body.errors[0].field).toBe("email");
    });

    it("repassa o status 409 (e-mail/matrícula duplicados) ao cliente", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        const problemBody = JSON.stringify({
            title: "Conflito",
            status: 409,
            detail: "E-mail já cadastrado.",
        });
        mockApiFetch.mockResolvedValue(
            new Response(problemBody, {
                status: 409,
                headers: { "Content-Type": "application/problem+json" },
            })
        );

        const res = await POST(makeRequest(dadosValidos));
        expect(res.status).toBe(409);

        const body = await res.json();
        expect(body.detail).toBe("E-mail já cadastrado.");
    });

    it("preserva o Content-Type do backend na resposta", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        mockApiFetch.mockResolvedValue(
            new Response("{}", {
                status: 400,
                headers: { "Content-Type": "application/problem+json" },
            })
        );

        const res = await POST(makeRequest(dadosValidos));
        expect(res.headers.get("Content-Type")).toBe("application/problem+json");
    });
});

// ---------------------------------------------------------------------------
// Corpo inválido
// ---------------------------------------------------------------------------
describe("POST /api/usuarios — corpo inválido", () => {
    it("retorna 400 quando o corpo não é JSON válido", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));

        const reqInvalida = new Request("http://localhost/api/usuarios", {
            method: "POST",
            body: "isso-nao-e-json",
            headers: { "Content-Type": "application/json" },
        });

        const res = await POST(reqInvalida);
        expect(res.status).toBe(400);

        const body = await res.json();
        expect(body.title).toBe("Requisição inválida");
    });
});


// ===========================================================================
// DELETE /api/usuarios
// ===========================================================================

function makeDeleteRequest(email?: string) {
    const url = email
        ? `http://localhost/api/usuarios?email=${encodeURIComponent(email)}`
        : "http://localhost/api/usuarios";
    return new Request(url, { method: "DELETE" });
}

describe("DELETE /api/usuarios — controle de acesso (RN-01)", () => {
    it("retorna 403 quando não há cookie de role", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore(undefined));

        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(403);

        const body = await res.json();
        expect(body.title).toBe("Acesso negado");
        expect(body.detail).toBe("Somente administradores podem remover usuários.");
    });

    it("retorna 403 quando role é 'WEG'", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("WEG"));
        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(403);
    });

    it("retorna 403 quando role é 'MANAGEMENT'", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("MANAGEMENT"));
        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(403);
    });

    it("retorna 403 quando role é 'SENAI'", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("SENAI"));
        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(403);
    });
});

describe("DELETE /api/usuarios — validação de parâmetro", () => {
    it("retorna 400 quando o parâmetro de e-mail não é fornecido", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));

        const res = await DELETE(makeDeleteRequest());
        expect(res.status).toBe(400);

        const body = await res.json();
        expect(body.title).toBe("Requisição inválida");
        expect(body.detail).toBe("Informe o e-mail do usuário a ser removido.");
        expect(mockApiFetch).not.toHaveBeenCalled();
    });
});

describe("DELETE /api/usuarios — remoção com sucesso", () => {
    it("chama apiFetch com o endpoint e método corretos e retorna 204", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        mockApiFetch.mockResolvedValue(
            new Response(null, {
                status: 204,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(204);

        expect(mockApiFetch).toHaveBeenCalledWith(
            "/usuarios/maria%40weg.net",
            expect.objectContaining({
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
            })
        );

        // Status 204 não deve ter corpo
        const text = await res.text();
        expect(text).toBe("");
    });

    it("retorna resposta com corpo quando backend responde 200", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        mockApiFetch.mockResolvedValue(
            new Response(JSON.stringify({ message: "Removido com sucesso" }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            })
        );

        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.message).toBe("Removido com sucesso");
    });
});

describe("DELETE /api/usuarios — erros da API", () => {
    it("repassa o status 404 quando o usuário não existe no backend", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        const problemBody = JSON.stringify({
            title: "Não encontrado",
            status: 404,
            detail: "Usuário não encontrado.",
        });
        mockApiFetch.mockResolvedValue(
            new Response(problemBody, {
                status: 404,
                headers: { "Content-Type": "application/problem+json" },
            })
        );

        const res = await DELETE(makeDeleteRequest("inexistente@weg.net"));
        expect(res.status).toBe(404);

        const body = await res.json();
        expect(body.detail).toBe("Usuário não encontrado.");
        expect(res.headers.get("Content-Type")).toBe("application/problem+json");
    });

    it("repassa o status 409 quando o usuário possui vínculos que impedem exclusão", async () => {
        mockCookies.mockResolvedValue(fakeCookieStore("ADMIN"));
        const problemBody = JSON.stringify({
            title: "Conflito",
            status: 409,
            detail: "Não é possível remover usuário com reservas ativas.",
        });
        mockApiFetch.mockResolvedValue(
            new Response(problemBody, {
                status: 409,
                headers: { "Content-Type": "application/problem+json" },
            })
        );

        const res = await DELETE(makeDeleteRequest("maria@weg.net"));
        expect(res.status).toBe(409);

        const body = await res.json();
        expect(body.detail).toBe("Não é possível remover usuário com reservas ativas.");
    });
});
