/**
 * Testes unitários para formulários e regras de reservas:
 * - novaReserva.ts (Salas)
 * - novaReservaDispositivo.ts (Dispositivos/Equipamentos)
 * - utils.ts (Filtros, formatação de data/hora, regras de cancelamento)
 */
import {
    validar as validarSala,
    errosDoProblema as errosProblemaSala,
    dataComAntecedencia,
    type NovaReservaForm,
} from "@/features/reservas/novaReserva";
import {
    validar as validarDispositivo,
    errosDoProblema as errosProblemaDispositivo,
    normalizarTipo,
    tipoDoNome,
    type NovaReservaDispositivoForm,
} from "@/features/reservas/novaReservaDispositivo";
import {
    filtrar,
    formatarDataHora,
    podeCancelar,
    ehSala,
    rotuloTipo,
} from "@/features/reservas/utils";
import type { Reserva } from "@/features/reservas/types";
import type { ProblemDetails } from "@/lib/problem";

// ===========================================================================
// 1. VALIDAÇÃO DE RESERVA DE SALAS (novaReserva.ts)
// ===========================================================================
describe("novaReserva.ts — Validação de Reserva de Sala", () => {
    // Cria uma data futura em dia de semana (segunda a sexta)
    const dataFuturaValida = (() => {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        while (d.getDay() === 0 || d.getDay() === 6) {
            d.setDate(d.getDate() + 1);
        }
        return d.toISOString().slice(0, 10);
    })();

    const dadosValidos: NovaReservaForm = {
        salaId: "sala-101",
        data: dataFuturaValida,
        horaInicio: "08:00",
        horaFim: "10:00",
        justificativa: "Reunião de diretoria",
    };

    it("retorna vazio quando todos os campos são válidos", () => {
        expect(validarSala(dadosValidos)).toEqual({});
    });

    it("exige salaId", () => {
        const erros = validarSala({ ...dadosValidos, salaId: "" });
        expect(erros.salaId).toBe("Selecione uma sala.");
    });

    it("exige data", () => {
        const erros = validarSala({ ...dadosValidos, data: "" });
        expect(erros.data).toBe("Informe a data.");
    });

    it("bloqueia data no passado", () => {
        const erros = validarSala({ ...dadosValidos, data: "2020-01-01" });
        expect(erros.data).toBe("Não é possível reservar uma data passada.");
    });

    it("bloqueia finais de semana na data", () => {
        // Encontra um sábado futuro
        const d = new Date();
        d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
        const sabado = d.toISOString().slice(0, 10);

        const erros = validarSala({ ...dadosValidos, data: sabado });
        expect(erros.data).toBe("Não é possível reservar aos sábados e domingos.");
    });

    it("exige hora de início", () => {
        const erros = validarSala({ ...dadosValidos, horaInicio: "" });
        expect(erros.horaInicio).toBe("Informe o horário de início.");
    });

    it("bloqueia hora de início fora do expediente (antes das 07:30)", () => {
        const erros = validarSala({ ...dadosValidos, horaInicio: "07:00" });
        expect(erros.horaInicio).toContain("07:30");
    });

    it("exige hora de término", () => {
        const erros = validarSala({ ...dadosValidos, horaFim: "" });
        expect(erros.horaFim).toBe("Informe o horário de término.");
    });

    it("bloqueia término anterior ou igual ao início", () => {
        expect(validarSala({ ...dadosValidos, horaInicio: "10:00", horaFim: "09:00" }).horaFim).toBe(
            "O término deve ser posterior ao início."
        );
        expect(validarSala({ ...dadosValidos, horaInicio: "10:00", horaFim: "10:00" }).horaFim).toBe(
            "O término deve ser posterior ao início."
        );
    });

    it("exige justificativa não vazia", () => {
        const erros = validarSala({ ...dadosValidos, justificativa: "   " });
        expect(erros.justificativa).toBe("Informe a finalidade da reserva.");
    });

    it("errosDoProblema() mapeia campos do RFC 7807 para o formulário de sala", () => {
        const problema: ProblemDetails = {
            errors: [
                { field: "roomId", message: "Sala inexistente." },
                { field: "startAt", message: "Horário de início ocupado." },
                { field: "endAt", message: "Horário de término inválido." },
                { field: "purpose", message: "Justificativa muito curta." },
            ],
        };
        const erros = errosProblemaSala(problema);
        expect(erros.salaId).toBe("Sala inexistente.");
        expect(erros.horaInicio).toBe("Horário de início ocupado.");
        expect(erros.horaFim).toBe("Horário de término inválido.");
        expect(erros.justificativa).toBe("Justificativa muito curta.");
    });
});

// ===========================================================================
// 2. VALIDAÇÃO DE RESERVA DE DISPOSITIVOS (novaReservaDispositivo.ts)
// ===========================================================================
describe("novaReservaDispositivo.ts — Validação de Reserva de Equipamento", () => {
    const dataFuturaValida = (() => {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        while (d.getDay() === 0 || d.getDay() === 6) {
            d.setDate(d.getDate() + 1);
        }
        return d.toISOString().slice(0, 10);
    })();

    const dadosValidos: NovaReservaDispositivoForm = {
        tipo: "NOTEBOOK",
        quantidade: "3",
        data: dataFuturaValida,
        horaInicio: "08:00",
        horaFim: "12:00",
        justificativa: "Apresentação para clientes",
    };

    it("retorna vazio quando todos os campos são válidos e dentro do limite", () => {
        expect(validarDispositivo(dadosValidos, 10)).toEqual({});
    });

    it("exige seleção de tipo", () => {
        const erros = validarDispositivo({ ...dadosValidos, tipo: "" }, 10);
        expect(erros.tipo).toBe("Selecione o dispositivo.");
    });

    it("exige quantidade positiva e inteira", () => {
        expect(validarDispositivo({ ...dadosValidos, quantidade: "0" }, 10).quantidade).toBe(
            "Informe uma quantidade de pelo menos 1."
        );
        expect(validarDispositivo({ ...dadosValidos, quantidade: "-2" }, 10).quantidade).toBe(
            "Informe uma quantidade de pelo menos 1."
        );
        expect(validarDispositivo({ ...dadosValidos, quantidade: "1.5" }, 10).quantidade).toBe(
            "Informe uma quantidade de pelo menos 1."
        );
        expect(validarDispositivo({ ...dadosValidos, quantidade: "" }, 10).quantidade).toBe(
            "Informe uma quantidade de pelo menos 1."
        );
    });

    it("bloqueia quantidade superior à quantidade máxima disponível", () => {
        const erros = validarDispositivo({ ...dadosValidos, quantidade: "5" }, 3);
        expect(erros.quantidade).toBe("Quantidade máxima disponível: 3.");
    });

    it("exibe mensagem específica quando a quantidade máxima disponível for zero", () => {
        const erros = validarDispositivo({ ...dadosValidos, quantidade: "1" }, 0);
        expect(erros.quantidade).toBe("Não há unidades disponíveis para este período.");
    });

    it("normalizarTipo() e tipoDoNome() reconhecem aliases comuns de equipamentos", () => {
        expect(normalizarTipo("TABLET")).toBe("TABLET");
        expect(normalizarTipo("NOTEBOOK")).toBe("NOTEBOOK");
        expect(normalizarTipo("HEADPHONE")).toBe("HEADPHONE");

        expect(tipoDoNome("Tablet Samsung Galaxy")).toBe("TABLET");
        expect(tipoDoNome("Notebook Dell Latitude")).toBe("NOTEBOOK");
        expect(tipoDoNome("Fone de Ouvido JBL")).toBe("HEADPHONE");
        expect(tipoDoNome("Headset Microsoft")).toBe("HEADPHONE");
        expect(tipoDoNome("Equipamento Desconhecido")).toBeUndefined();
    });

    it("errosDoProblema() mapeia campos RFC 7807 para formulário de dispositivos", () => {
        const problema: ProblemDetails = {
            errors: [
                { field: "deviceCategory", message: "Categoria indisponível." },
                { field: "quantity", message: "Estoque insuficiente." },
                { field: "startAt", message: "Início inválido." },
                { field: "endAt", message: "Término inválido." },
                { field: "purpose", message: "Justificativa obrigatória." },
            ],
        };
        const erros = errosProblemaDispositivo(problema);
        expect(erros.tipo).toBe("Categoria indisponível.");
        expect(erros.quantidade).toBe("Estoque insuficiente.");
        expect(erros.horaInicio).toBe("Início inválido.");
        expect(erros.horaFim).toBe("Término inválido.");
        expect(erros.justificativa).toBe("Justificativa obrigatória.");
    });
});

// ===========================================================================
// 3. UTILS DE RESERVAS (features/reservas/utils.ts)
// ===========================================================================
describe("reservas/utils.ts — Regras, Filtros e Formatações", () => {
    const mockReservaSala: Reserva = {
        id: "res-1",
        tipo: "SALA",
        item: "Sala de Reunião A",
        nome: "Maria Santos",
        quantidade: null,
        status: "PENDENTE",
        inicio: "2026-06-10T11:00:00Z", // 08:00 em SP
        fim: "2026-06-10T13:00:00Z",
        finalidade: null,
        motivoRecusa: null,
        solicitadaEm: "2026-06-01T10:00:00Z",
    };

    const mockReservaNotebook: Reserva = {
        id: "res-2",
        tipo: "NOTEBOOK",
        item: "Notebook Dell",
        nome: "Carlos Silva",
        quantidade: 2,
        status: "APROVADA",
        inicio: "2026-06-10T17:00:00Z", // 14:00 em SP
        fim: "2026-06-10T20:00:00Z",
        finalidade: null,
        motivoRecusa: null,
        solicitadaEm: "2026-06-01T10:00:00Z",
    };

    const mockReservaRecusada: Reserva = {
        id: "res-3",
        tipo: "TABLET",
        item: "Tablet iPad",
        nome: "Lucas Lima",
        quantidade: 1,
        status: "RECUSADA",
        inicio: "2026-06-12T12:00:00Z",
        fim: "2026-06-12T14:00:00Z",
        finalidade: null,
        motivoRecusa: "Equipamento em manutenção.",
        solicitadaEm: "2026-06-01T10:00:00Z",
    };

    const mockReservaCancelada: Reserva = {
        id: "res-4",
        tipo: "HEADPHONE",
        item: "Fone JBL",
        nome: "Julia Costa",
        quantidade: 1,
        status: "CANCELADA",
        inicio: "2026-06-12T15:00:00Z",
        fim: "2026-06-12T17:00:00Z",
        finalidade: null,
        motivoRecusa: null,
        solicitadaEm: "2026-06-01T10:00:00Z",
    };

    const lista = [mockReservaSala, mockReservaNotebook, mockReservaRecusada, mockReservaCancelada];

    it("ehSala() identifica se a reserva é de sala", () => {
        expect(ehSala(mockReservaSala)).toBe(true);
        expect(ehSala(mockReservaNotebook)).toBe(false);
    });

    it("rotuloTipo() retorna 'Sala' ou 'Dispositivo'", () => {
        expect(rotuloTipo(mockReservaSala)).toBe("Sala");
        expect(rotuloTipo(mockReservaNotebook)).toBe("Dispositivo");
    });

    it("podeCancelar() retorna true somente para PENDENTE e APROVADA", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2026-06-05T15:00:00Z"));
        try {
            expect(podeCancelar(mockReservaSala)).toBe(true);
            expect(podeCancelar(mockReservaNotebook)).toBe(true);
            expect(podeCancelar(mockReservaRecusada)).toBe(false);
            expect(podeCancelar(mockReservaCancelada)).toBe(false);
        } finally {
            jest.useRealTimers();
        }
    });

    it("formatarDataHora() formata com fuso de São Paulo", () => {
        // "2026-06-10T11:00:00Z" em UTC-3 é "10/06/2026 08:00"
        const formatada = formatarDataHora("2026-06-10T11:00:00Z");
        expect(formatada).toBe("10/06/2026 08:00");
    });

    it("filtrar() filtra por aba 'SALAS' e 'DISPOSITIVOS'", () => {
        const apenasSalas = filtrar(lista, { aba: "SALAS", busca: "", periodo: "TODOS" });
        expect(apenasSalas).toHaveLength(1);
        expect(apenasSalas[0].id).toBe("res-1");

        const apenasDispositivos = filtrar(lista, { aba: "DISPOSITIVOS", busca: "", periodo: "TODOS" });
        expect(apenasDispositivos).toHaveLength(3);
        expect(apenasDispositivos.every((r) => r.tipo !== "SALA")).toBe(true);
    });

    it("filtrar() filtra por termo de busca ignorando acentuação e caixa", () => {
        const resultadoNome = filtrar(lista, { aba: "TODAS", busca: "carlos", periodo: "TODOS" });
        expect(resultadoNome).toHaveLength(1);
        expect(resultadoNome[0].nome).toBe("Carlos Silva");

        const resultadoItem = filtrar(lista, { aba: "TODAS", busca: "reuniao", periodo: "TODOS" });
        expect(resultadoItem).toHaveLength(1);
        expect(resultadoItem[0].item).toBe("Sala de Reunião A");

        const resultadoStatus = filtrar(lista, { aba: "TODAS", busca: "recusada", periodo: "TODOS" });
        expect(resultadoStatus).toHaveLength(1);
        expect(resultadoStatus[0].status).toBe("RECUSADA");
    });
});
