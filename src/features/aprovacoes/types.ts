import type { TipoReserva } from "@/features/reservas/types";

export interface ReservaAprovacao {
    id: string;
    tipo: TipoReserva;
    recurso: string;
    quantidade: number | null;
    inicio: string;
    fim: string;
    solicitanteNome: string;
    solicitanteCargo: string | null;
    finalidade: string | null;
    preAprovadaSenai: boolean;
    /** Status vindo do back (ex.: PENDING_SENAI, PENDING_WEG). */
    status?: string | null;
}

export type AcaoReserva = "APROVAR" | "RECUSAR" | "CANCELAR";
