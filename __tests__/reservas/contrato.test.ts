/**
 * Testes unitários para regras de contrato de reservas (features/reservas/contrato.ts)
 * Cobertura:
 * - Conversão de data/hora no fuso America/Sao_Paulo (-03:00)
 * - Validação de horário de expediente (07:30 às 21:45)
 * - Verificação de data/hora no passado
 * - Verificação de finais de semana (sábado e domingo bloqueados)
 * - Criação de payloads para salas e dispositivos
 */
import {
    paraInstante,
    foraDoExpediente,
    inicioNoPassado,
    ehFimDeSemana,
    requestSala,
    requestDispositivo,
    HORA_MIN,
    HORA_MAX,
    MSG_EXPEDIENTE,
    MSG_FIM_DE_SEMANA,
} from "@/features/reservas/contrato";

describe("contrato.ts — Horários e Expediente", () => {
    it("deve definir limites de expediente entre 07:30 e 21:45", () => {
        expect(HORA_MIN).toBe("07:30");
        expect(HORA_MAX).toBe("21:45");
        expect(MSG_EXPEDIENTE).toContain("07:30");
        expect(MSG_EXPEDIENTE).toContain("21:45");
    });

    it("foraDoExpediente() deve retornar true para horários antes das 07:30", () => {
        expect(foraDoExpediente("06:00")).toBe(true);
        expect(foraDoExpediente("07:00")).toBe(true);
        expect(foraDoExpediente("07:29")).toBe(true);
    });

    it("foraDoExpediente() deve retornar true para horários após as 21:45", () => {
        expect(foraDoExpediente("21:46")).toBe(true);
        expect(foraDoExpediente("22:00")).toBe(true);
        expect(foraDoExpediente("23:30")).toBe(true);
    });

    it("foraDoExpediente() deve retornar false para horários dentro do expediente", () => {
        expect(foraDoExpediente("07:30")).toBe(false);
        expect(foraDoExpediente("12:00")).toBe(false);
        expect(foraDoExpediente("18:30")).toBe(false);
        expect(foraDoExpediente("21:45")).toBe(false);
    });
});

describe("contrato.ts — Fuso Horário e Instantes (America/Sao_Paulo)", () => {
    it("paraInstante() converte data e hora locais para string ISO com offset -03:00", () => {
        const iso = paraInstante("2026-05-15", "10:00");
        // 10:00 em UTC-3 corresponde a 13:00 UTC
        expect(iso).toBe(new Date("2026-05-15T10:00:00-03:00").toISOString());
        expect(new Date(iso).getUTCHours()).toBe(13);
    });
});

describe("contrato.ts — Verificação de Passado e Finais de Semana", () => {
    it("ehFimDeSemana() identifica sábados e domingos corretamente", () => {
        // 2026-05-09 é sábado, 2026-05-10 é domingo
        expect(ehFimDeSemana("2026-05-09")).toBe(true);
        expect(ehFimDeSemana("2026-05-10")).toBe(true);

        // 2026-05-08 (sexta) e 2026-05-11 (segunda)
        expect(ehFimDeSemana("2026-05-08")).toBe(false);
        expect(ehFimDeSemana("2026-05-11")).toBe(false);
        expect(MSG_FIM_DE_SEMANA).toBe("Não é possível reservar aos sábados e domingos.");
    });

    it("inicioNoPassado() retorna true se a data/hora for anterior ao momento atual", () => {
        const agora = new Date("2026-05-15T10:00:00-03:00").getTime();

        expect(inicioNoPassado("2026-05-15", "09:59", agora)).toBe(true);
        expect(inicioNoPassado("2026-05-14", "15:00", agora)).toBe(true);
        expect(inicioNoPassado("2026-05-15", "10:00", agora)).toBe(true); // mesmo instante conta como passado
    });

    it("inicioNoPassado() retorna false se a data/hora for no futuro", () => {
        const agora = new Date("2026-05-15T10:00:00-03:00").getTime();

        expect(inicioNoPassado("2026-05-15", "10:01", agora)).toBe(false);
        expect(inicioNoPassado("2026-05-16", "08:00", agora)).toBe(false);
    });
});

describe("contrato.ts — Montagem de Requests para a API", () => {
    it("requestSala() gera o payload de reserva de sala esperado pelo backend", () => {
        const req = requestSala({
            salaId: "room-123",
            data: "2026-06-10",
            horaInicio: "08:00",
            horaFim: "10:00",
            justificativa: "Reunião de alinhamento de projeto",
        });

        expect(req).toEqual({
            roomId: "room-123",
            startAt: new Date("2026-06-10T08:00:00-03:00").toISOString(),
            endAt: new Date("2026-06-10T10:00:00-03:00").toISOString(),
            purpose: "Reunião de alinhamento de projeto",
        });
    });

    it("requestDispositivo() gera o payload de reserva de equipamento esperado pelo backend", () => {
        const req = requestDispositivo({
            tipo: "NOTEBOOK",
            quantidade: 5,
            data: "2026-06-10",
            horaInicio: "13:30",
            horaFim: "17:00",
            justificativa: "Treinamento técnico de novos colaboradores",
        });

        expect(req).toEqual({
            deviceCategory: "NOTEBOOK",
            quantity: 5,
            startAt: new Date("2026-06-10T13:30:00-03:00").toISOString(),
            endAt: new Date("2026-06-10T17:00:00-03:00").toISOString(),
            purpose: "Treinamento técnico de novos colaboradores",
        });
    });
});
