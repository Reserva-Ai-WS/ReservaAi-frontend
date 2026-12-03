import type { TipoReserva } from "./types";

const FUSO = "America/Sao_Paulo";

const PARTES_DO_FUSO = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
});

function deslocamentoDoFuso(instante: number): number {
    const partes = Object.fromEntries(
        PARTES_DO_FUSO.formatToParts(new Date(instante)).map((p) => [p.type, p.value]),
    );
    const comoUtc = Date.UTC(
        Number(partes.year), Number(partes.month) - 1, Number(partes.day),
        Number(partes.hour), Number(partes.minute), Number(partes.second),
    );
    return comoUtc - instante;
}

function instanteEmSaoPaulo(data: string, hora: string): number {
    const [ano, mes, dia] = data.split("-").map(Number);
    const [h, m] = hora.split(":").map(Number);
    const relogio = Date.UTC(ano, mes - 1, dia, h, m);
    const aproximado = relogio - deslocamentoDoFuso(relogio);
    return relogio - deslocamentoDoFuso(aproximado);
}

export function paraInstante(data: string, hora: string): string {
    return new Date(instanteEmSaoPaulo(data, hora)).toISOString();
}

export const HORA_MIN = "07:30";
export const HORA_MAX = "21:45";
export const foraDoExpediente = (hora: string) => hora < HORA_MIN || hora > HORA_MAX;
export const MSG_EXPEDIENTE = `Escolha um horário entre ${HORA_MIN} e ${HORA_MAX}.`;
export const MSG_FIM_DE_SEMANA = "Não é possível reservar aos sábados e domingos.";

export function inicioNoPassado(data: string, hora: string, agora = Date.now()): boolean {
    return instanteEmSaoPaulo(data, hora) <= agora;
}

export function ehFimDeSemana(data: string): boolean {
    const [a, m, d] = data.split("-").map(Number);
    const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
    return dia === 0 || dia === 6;
}

export const CATEGORIA: Record<Exclude<TipoReserva, "SALA">, string> = {
    TABLET: "TABLET",
    NOTEBOOK: "NOTEBOOK",
    HEADPHONE: "HEADPHONE",
};

export interface ReservaRequest {
    roomId?: string;
    deviceCategory?: string;
    quantity?: number;
    startAt: string;
    endAt: string;
    purpose: string;
}

export function requestSala(d: {
    salaId: string; data: string; horaInicio: string; horaFim: string; justificativa: string;
}): ReservaRequest {
    return {
        roomId: d.salaId,
        startAt: paraInstante(d.data, d.horaInicio),
        endAt: paraInstante(d.data, d.horaFim),
        purpose: d.justificativa,
    };
}

export function requestDispositivo(d: {
    tipo: Exclude<TipoReserva, "SALA">; quantidade: number;
    data: string; horaInicio: string; horaFim: string; justificativa: string;
}): ReservaRequest {
    return {
        deviceCategory: CATEGORIA[d.tipo],
        quantity: d.quantidade,
        startAt: paraInstante(d.data, d.horaInicio),
        endAt: paraInstante(d.data, d.horaFim),
        purpose: d.justificativa,
    };
}
