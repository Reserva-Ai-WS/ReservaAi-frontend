/**
 * @jest-environment node
 */

/**
 * Testes para src/lib/auth/sessao.ts:
 * - expiracaoDoToken lê o claim exp (em segundos) do JWT e devolve milissegundos
 * - Tokens opacos, malformados ou sem exp devolvem null
 * - tokenExpirado compara a expiração com o instante informado
 */
import { expiracaoDoToken, tokenExpirado } from "@/lib/auth/sessao";

function jwt(payload: object) {
    const parte = (obj: object) => Buffer.from(JSON.stringify(obj)).toString("base64url");
    return `${parte({ alg: "HS256", typ: "JWT" })}.${parte(payload)}.assinatura`;
}

describe("expiracaoDoToken", () => {
    it("converte o exp (segundos) para milissegundos", () => {
        expect(expiracaoDoToken(jwt({ sub: "ana", exp: 1_800_000_000 }))).toBe(
            1_800_000_000_000
        );
    });

    it("lê payloads com caracteres acentuados", () => {
        expect(expiracaoDoToken(jwt({ nome: "José Ângelo", exp: 1_800_000_000 }))).toBe(
            1_800_000_000_000
        );
    });

    it("devolve null para token opaco", () => {
        expect(expiracaoDoToken("abc")).toBeNull();
    });

    it("devolve null quando o payload não é JSON válido", () => {
        expect(expiracaoDoToken("a.%%%.c")).toBeNull();
    });

    it("devolve null quando não há exp numérico", () => {
        expect(expiracaoDoToken(jwt({ sub: "ana" }))).toBeNull();
        expect(expiracaoDoToken(jwt({ exp: "amanhã" }))).toBeNull();
    });
});

describe("tokenExpirado", () => {
    const agora = 1_800_000_000_000;

    it("é verdadeiro quando o exp já passou", () => {
        expect(tokenExpirado(jwt({ exp: 1_799_999_999 }), agora)).toBe(true);
    });

    it("é verdadeiro exatamente no instante de expiração", () => {
        expect(tokenExpirado(jwt({ exp: 1_800_000_000 }), agora)).toBe(true);
    });

    it("é falso enquanto o token ainda é válido", () => {
        expect(tokenExpirado(jwt({ exp: 1_800_000_001 }), agora)).toBe(false);
    });

    it("é falso quando a expiração não pode ser lida", () => {
        expect(tokenExpirado("abc", agora)).toBe(false);
    });
});
