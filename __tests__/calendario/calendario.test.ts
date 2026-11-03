/**
 * Testes unitários para src/lib/calendario.ts:
 * - gerarDias(): grade começa no domingo, é múltipla de 7 e cobre o mês inteiro
 * - Meses que começam no domingo, meses de 28 dias e fevereiro bissexto
 * - nomeDoMes(): nome capitalizado em pt-BR com o ano
 */
import { gerarDias, nomeDoMes } from "@/lib/calendario";

function chaves(dias: Date[]) {
    return dias.map((d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
}

describe("gerarDias()", () => {
    it("começa no domingo e termina no sábado", () => {
        const dias = gerarDias(new Date(2026, 5, 1)); // junho/2026 começa na segunda

        expect(dias).toHaveLength(35);
        expect(dias[0].getDay()).toBe(0);
        expect(dias[dias.length - 1].getDay()).toBe(6);
    });

    it("preenche os dias do mês anterior e do seguinte", () => {
        const dias = gerarDias(new Date(2026, 5, 1));

        expect(chaves(dias).slice(0, 2)).toEqual(["2026-5-31", "2026-6-1"]);
        expect(chaves(dias).slice(-4)).toEqual([
            "2026-7-1",
            "2026-7-2",
            "2026-7-3",
            "2026-7-4",
        ]);
    });

    it("gera dias consecutivos, sem buracos", () => {
        const dias = gerarDias(new Date(2026, 5, 1));

        dias.forEach((dia, i) => {
            if (i === 0) return;
            const anterior = dias[i - 1];
            const esperado = new Date(
                anterior.getFullYear(),
                anterior.getMonth(),
                anterior.getDate() + 1
            );
            expect(dia.toDateString()).toBe(esperado.toDateString());
        });
    });

    it("não adiciona dias extras quando o mês começa no domingo", () => {
        const dias = gerarDias(new Date(2026, 2, 1)); // março/2026 começa no domingo

        expect(dias).toHaveLength(35); // 31 dias arredondados para 5 semanas
        expect(chaves(dias)[0]).toBe("2026-3-1");
        expect(chaves(dias)[dias.length - 1]).toBe("2026-4-4");
    });

    it("gera 28 posições para fevereiro que começa no domingo", () => {
        const dias = gerarDias(new Date(2026, 1, 1)); // fevereiro/2026 começa no domingo

        expect(dias).toHaveLength(28);
        expect(chaves(dias)[0]).toBe("2026-2-1");
        expect(chaves(dias)[27]).toBe("2026-2-28");
    });

    it("contempla o dia extra de fevereiro bissexto", () => {
        const dias = gerarDias(new Date(2028, 1, 1)); // fevereiro/2028 é bissexto

        expect(dias).toHaveLength(35);
        expect(chaves(dias)).toContain("2028-2-29");
    });
});

describe("nomeDoMes()", () => {
    it.each([
        [new Date(2026, 5, 1), "Junho 2026"],
        [new Date(2026, 1, 15), "Fevereiro 2026"],
        [new Date(2026, 2, 10), "Março 2026"],
        [new Date(2026, 11, 31), "Dezembro 2026"],
        [new Date(2027, 0, 1), "Janeiro 2027"],
    ])("formata %s como %s", (data, esperado) => {
        expect(nomeDoMes(data)).toBe(esperado);
    });
});
