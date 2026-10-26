import type { ProblemDetails } from "@/lib/problem";

export interface SalaOpcao {
    id: string | number;
    nome: string;
}

/** O que o formulário coleta (mesmos nomes do corpo pedido na issue FRONT-04). */
export interface NovaReservaForm {
    salaId: string;
    data: string;
    horaInicio: string;
    horaFim: string;
    justificativa: string;
}

export type CampoReserva = keyof NovaReservaForm;
export type ErrosReserva = Partial<Record<CampoReserva, string>>;

export const MIN_DIAS_ANTECEDENCIA = 2;

const FUSO = "America/Sao_Paulo";

export function dataComAntecedencia(dias: number, agora = new Date()) {
    const [a, m, d] = agora.toLocaleDateString("sv-SE", { timeZone: FUSO }).split("-").map(Number);
    return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

export const dataMinima = () => dataComAntecedencia(MIN_DIAS_ANTECEDENCIA);

export function validar(v: NovaReservaForm): ErrosReserva {
    const erros: ErrosReserva = {};

    if (!v.salaId) erros.salaId = "Selecione uma sala.";

    if (!v.data) erros.data = "Informe a data.";
    else if (v.data < dataComAntecedencia(0)) erros.data = "Não é possível reservar uma data passada.";
    else if (v.data < dataMinima()) erros.data = `A reserva deve ser feita com, no mínimo, ${MIN_DIAS_ANTECEDENCIA} dias de antecedência.`;

    if (!v.horaInicio) erros.horaInicio = "Informe o horário de início.";
    if (!v.horaFim) erros.horaFim = "Informe o horário de término.";
    else if (v.horaInicio && v.horaFim <= v.horaInicio) erros.horaFim = "O término deve ser posterior ao início.";

    if (!v.justificativa.trim()) erros.justificativa = "Informe a finalidade da reserva."; // RN-06

    return erros;
}

const CAMPO_DO_BACK: Record<string, CampoReserva> = {
    roomId: "salaId",
    startTime: "horaInicio",
    endTime: "horaFim",
    purpose: "justificativa",
};

export function errosDoProblema(p: ProblemDetails): ErrosReserva {
    const erros: ErrosReserva = {};
    for (const e of p.errors ?? []) {
        const campo = CAMPO_DO_BACK[e.field];
        if (campo && !erros[campo]) erros[campo] = e.message;
    }
    return erros;
}