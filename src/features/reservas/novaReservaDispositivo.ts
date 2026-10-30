import type { ProblemDetails } from "@/lib/problem";
import { dataComAntecedencia } from "./novaReserva";
import type { TipoReserva } from "./types";
import { ehFimDeSemana, foraDoExpediente, inicioNoPassado, MSG_EXPEDIENTE, MSG_FIM_DE_SEMANA } from "./contrato";


export type TipoDispositivo = Exclude<TipoReserva, "SALA">;

export const DISPOSITIVOS: { id: TipoDispositivo; rotulo: string; singular: string; plural: string }[] = [
    { id: "TABLET", rotulo: "Tablet", singular: "tablet", plural: "tablets" },
    { id: "NOTEBOOK", rotulo: "Notebook", singular: "notebook", plural: "notebooks" },
    { id: "HEADPHONE", rotulo: "Fone de Ouvido", singular: "fone de ouvido", plural: "fones de ouvido" },
];

export function tipoDoNome(nome?: string): TipoDispositivo | undefined {
    const n = (nome ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (n.includes("tablet")) return "TABLET";
    if (n.includes("notebook")) return "NOTEBOOK";
    if (n.includes("fone") || n.includes("headphone") || n.includes("headset")) return "HEADPHONE";
    return undefined;
}

export function normalizarTipo(valor?: string): TipoDispositivo | undefined {
    if (!valor) return undefined;
    const id = valor.trim().toUpperCase();
    return DISPOSITIVOS.find((d) => d.id === id)?.id ?? tipoDoNome(valor);
}

export const HORARIOS = Array.from({ length: 33 }, (_, i) => {
    const minutos = 6 * 60 + i * 30;
    return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
});

export interface NovaReservaDispositivoForm {
    tipo: TipoDispositivo | "";
    quantidade: string;
    data: string;
    horaInicio: string;
    horaFim: string;
    justificativa: string;
}

export type CampoDispositivo = keyof NovaReservaDispositivoForm;
export type ErrosDispositivo = Partial<Record<CampoDispositivo, string>>;

export function validar(v: NovaReservaDispositivoForm, maximo: number | null): ErrosDispositivo {
    const erros: ErrosDispositivo = {};

    if (!v.tipo) erros.tipo = "Selecione o dispositivo.";

    const qtd = Number(v.quantidade);
    if (!v.quantidade.trim() || !Number.isInteger(qtd) || qtd < 1) {
        erros.quantidade = "Informe uma quantidade de pelo menos 1.";
    } else if (maximo !== null && qtd > maximo) {
        erros.quantidade = maximo === 0
            ? "Não há unidades disponíveis para este período."
            : `Quantidade máxima disponível: ${maximo}.`;
    }

    if (!v.data) erros.data = "Informe a data.";
    else if (v.data < dataComAntecedencia(0)) erros.data = "Não é possível reservar uma data passada.";
    else if (ehFimDeSemana(v.data)) erros.data = MSG_FIM_DE_SEMANA;

    if (!v.horaInicio) erros.horaInicio = "Informe o horário de início.";
    else if (foraDoExpediente(v.horaInicio)) erros.horaInicio = MSG_EXPEDIENTE;
    else if (v.data && !erros.data && inicioNoPassado(v.data, v.horaInicio)) erros.horaInicio = "O início deve ser no futuro.";

    if (!v.horaFim) erros.horaFim = "Informe o horário de término.";
    else if (foraDoExpediente(v.horaFim)) erros.horaFim = MSG_EXPEDIENTE;
    else if (v.horaInicio && v.horaFim <= v.horaInicio) erros.horaFim = "O término deve ser posterior ao início.";

    if (!v.justificativa.trim()) erros.justificativa = "Informe a finalidade da reserva.";

    return erros;
}

const CAMPO_DO_BACK: Record<string, CampoDispositivo> = {
    deviceCategory: "tipo",
    quantity: "quantidade",
    startAt: "horaInicio",
    endAt: "horaFim",
    purpose: "justificativa",
};

export function errosDoProblema(p: ProblemDetails): ErrosDispositivo {
    const erros: ErrosDispositivo = {};
    for (const e of p.errors ?? []) {
        const campo = CAMPO_DO_BACK[e.field];
        if (campo && !erros[campo]) erros[campo] = e.message;
    }
    return erros;
}