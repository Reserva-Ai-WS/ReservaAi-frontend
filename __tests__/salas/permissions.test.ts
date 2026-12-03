/**
 * Testes unitários para src/lib/auth/permissions.ts:
 * - podeGerenciarCatalogo(): somente WEG gerencia o catálogo (inclui salas)
 * - podeGerenciarTablets(): somente MANAGEMENT gerencia tablets
 */
import {
    podeGerenciarCatalogo,
    podeGerenciarTablets,
} from "@/lib/auth/permissions";

describe("permissions.ts — podeGerenciarCatalogo", () => {
    it("permite WEG gerenciar o catálogo de salas", () => {
        expect(podeGerenciarCatalogo("WEG")).toBe(true);
    });

    it.each(["ADMIN", "MANAGEMENT", "SENAI", ""])(
        "não permite o perfil %p gerenciar o catálogo",
        (role) => {
            expect(podeGerenciarCatalogo(role)).toBe(false);
        }
    );
});

describe("permissions.ts — podeGerenciarTablets", () => {
    it("permite MANAGEMENT gerenciar tablets", () => {
        expect(podeGerenciarTablets("MANAGEMENT")).toBe(true);
    });

    it.each(["WEG", "ADMIN", "SENAI", ""])(
        "não permite o perfil %p gerenciar tablets",
        (role) => {
            expect(podeGerenciarTablets(role)).toBe(false);
        }
    );
});
