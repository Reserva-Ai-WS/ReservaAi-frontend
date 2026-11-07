export type TipoReserva = "SALA" | "TABLET" | "NOTEBOOK" | "HEADPHONE";
export type StatusReserva = "PENDENTE" | "APROVADA" | "RECUSADA" | "CANCELADA";

export interface Reserva {
    id: string;
    tipo: TipoReserva;
    nome: string;
    item: string;
    quantidade: number | null;
    inicio: string;
    fim: string;
    status: StatusReserva;
    finalidade: string | null;
    motivoRecusa: string | null;
    solicitadaEm: string;
}

