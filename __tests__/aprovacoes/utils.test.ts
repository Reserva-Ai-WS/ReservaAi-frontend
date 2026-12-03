/**
 * Testes unitários para src/features/aprovacoes/utils.ts:
 * - Perfis aprovadores e mapas de rótulo/caminho
 * - filtrar(): Todas, Salas e Dispositivos
 * - formatarPeriodo(): mesmo dia x dias diferentes, no fuso America/Sao_Paulo
 * - descreverSolicitante(): junta apenas os campos preenchidos
 * - aguardandoSenai(): sala que ainda não passou pela etapa do SENAI (US-16)
 */
import type { ReservaAprovacao } from "@/features/aprovacoes/types";
import {
    CAMINHO_ACAO,
    ROLES_APROVADORES,
    ROTULO_TIPO,
    aguardandoSenai,
    descreverSolicitante,
    filtrar,
    formatarPeriodo,
} from "@/features/aprovacoes/utils";

function reserva(over: Partial<ReservaAprovacao> = {}): ReservaAprovacao {
    return {
        id: "res-1",
        tipo: "SALA",
        recurso: "Sala de Reunião A",
        quantidade: null,
        inicio: "2026-06-15T11:00:00.000Z",
        fim: "2026-06-15T13:00:00.000Z",
        solicitanteNome: "Ana Souza",
        solicitanteCargo: "Analista",
        finalidade: "Treinamento",
        preAprovadaSenai: true,
        ...over,
    };
}

// ===========================================================================
// 1. CONSTANTES DE PERFIL, TIPO E AÇÃO
// ===========================================================================
describe("aprovacoes/utils.ts — Constantes", () => {
    it("lista os perfis que podem aprovar, sem incluir ADMIN", () => {
        expect(ROLES_APROVADORES).toEqual(["WEG", "MANAGEMENT"]);
        expect(ROLES_APROVADORES).not.toContain("ADMIN");
    });

    it("mapeia cada tipo de reserva para o rótulo exibido", () => {
        expect(ROTULO_TIPO).toEqual({
            SALA: "Sala",
            TABLET: "Tablet",
            NOTEBOOK: "Notebook",
            HEADPHONE: "Fone",
        });
    });

    it("mapeia cada ação para o segmento da API", () => {
        expect(CAMINHO_ACAO).toEqual({
            APROVAR: "aprovar",
            RECUSAR: "recusar",
            CANCELAR: "cancelar",
        });
    });
});

// ===========================================================================
// 2. FILTRAR
// ===========================================================================
describe("aprovacoes/utils.ts — filtrar()", () => {
    const salas = reserva({ id: "sala-1", tipo: "SALA" });
    const notebook = reserva({ id: "note-1", tipo: "NOTEBOOK" });
    const tablet = reserva({ id: "tab-1", tipo: "TABLET" });
    const lista = [salas, notebook, tablet];

    it("retorna a lista intacta no filtro Todas", () => {
        expect(filtrar(lista, "TODAS")).toBe(lista);
    });

    it("retorna apenas reservas de sala", () => {
        expect(filtrar(lista, "SALAS")).toEqual([salas]);
    });

    it("retorna apenas dispositivos (tudo que não é sala)", () => {
        expect(filtrar(lista, "DISPOSITIVOS")).toEqual([notebook, tablet]);
    });

    it("retorna lista vazia quando não há itens do filtro", () => {
        expect(filtrar([salas], "DISPOSITIVOS")).toEqual([]);
        expect(filtrar([notebook], "SALAS")).toEqual([]);
    });
});

// ===========================================================================
// 3. FORMATAÇÃO DE PERÍODO
// ===========================================================================
describe("aprovacoes/utils.ts — formatarPeriodo()", () => {
    it("mostra data única quando início e fim caem no mesmo dia", () => {
        expect(
            formatarPeriodo("2026-06-15T11:00:00.000Z", "2026-06-15T13:30:00.000Z")
        ).toBe("15/06/2026 · 08:00 às 10:30");
    });

    it("repete a data quando o período atravessa dias", () => {
        expect(
            formatarPeriodo("2026-06-15T11:00:00.000Z", "2026-06-16T13:00:00.000Z")
        ).toBe("15/06/2026 08:00 às 16/06/2026 10:00");
    });

    it("converte o horário para America/Sao_Paulo (UTC-3)", () => {
        // 02:00 UTC ainda é o dia anterior (23:00) em São Paulo
        expect(
            formatarPeriodo("2026-06-16T02:00:00.000Z", "2026-06-16T02:30:00.000Z")
        ).toBe("15/06/2026 · 23:00 às 23:30");
    });
});

// ===========================================================================
// 4. DESCRIÇÃO DO SOLICITANTE
// ===========================================================================
describe("aprovacoes/utils.ts — descreverSolicitante()", () => {
    it("junta nome, cargo e finalidade com separador", () => {
        expect(descreverSolicitante(reserva())).toBe(
            "Ana Souza · Analista · Treinamento"
        );
    });

    it("omite cargo e finalidade quando são nulos", () => {
        expect(
            descreverSolicitante(
                reserva({ solicitanteCargo: null, finalidade: null })
            )
        ).toBe("Ana Souza");
    });

    it("omite apenas os campos vazios", () => {
        expect(
            descreverSolicitante(reserva({ solicitanteCargo: null }))
        ).toBe("Ana Souza · Treinamento");
    });
});

describe("aguardandoSenai()", () => {
    it("é verdadeiro para sala em PENDING_SENAI", () => {
        expect(aguardandoSenai(reserva({ status: "PENDING_SENAI" }))).toBe(true);
    });

    it("é falso para sala em PENDING_WEG", () => {
        expect(aguardandoSenai(reserva({ status: "PENDING_WEG" }))).toBe(false);
    });

    it("é falso quando o back não informa o status", () => {
        expect(aguardandoSenai(reserva())).toBe(false);
    });

    it("é falso para dispositivos", () => {
        expect(aguardandoSenai(reserva({ tipo: "TABLET", status: "PENDING_SENAI" }))).toBe(false);
    });
});
