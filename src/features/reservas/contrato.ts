import type { TipoReserva } from "./types";

const OFFSET_SAO_PAULO = "-03:00";

export function paraInstante(data: string, hora: string): string {
    return new Date(`${data}T${hora}:00${OFFSET_SAO_PAULO}`).toISOString();
}

export const HORA_MIN = "07:30";
export const HORA_MAX = "21:45";
export const foraDoExpediente = (hora: string) => hora < HORA_MIN || hora > HORA_MAX;
export const MSG_EXPEDIENTE = `Escolha um horário entre ${HORA_MIN} e ${HORA_MAX}.`;
export const MSG_FIM_DE_SEMANA = "Não é possível reservar aos sábados e domingos.";

export function inicioNoPassado(data: string, hora: string, agora = Date.now()): boolean {
    return new Date(`${data}T${hora}:00${OFFSET_SAO_PAULO}`).getTime() <= agora;
}

export function ehFimDeSemana(data: string): boolean {
    const [a, m, d] = data.split("-").map(Number);
    const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay(); // 0 = domingo, 6 = sábado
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
