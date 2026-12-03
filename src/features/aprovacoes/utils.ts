import type { TipoReserva } from "@/features/reservas/types";
import type { AcaoReserva, ReservaAprovacao } from "./types";

export const ROLES_APROVADORES = ["WEG", "MANAGEMENT"];

export const ROTULO_TIPO: Record<TipoReserva, string> = {
    SALA: "Sala",
    TABLET: "Tablet",
    NOTEBOOK: "Notebook",
    HEADPHONE: "Fone",
};

export const CAMINHO_ACAO: Record<AcaoReserva, string> = {
    APROVAR: "aprovar",
    RECUSAR: "recusar",
    CANCELAR: "cancelar",
};

export type Filtro = "TODAS" | "SALAS" | "DISPOSITIVOS";

export function filtrar(reservas: ReservaAprovacao[], filtro: Filtro) {
    if (filtro === "SALAS") return reservas.filter((r) => r.tipo === "SALA");
    if (filtro === "DISPOSITIVOS") return reservas.filter((r) => r.tipo !== "SALA");
    return reservas;
}

const FUSO = "America/Sao_Paulo";
const data = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: FUSO });
const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });

export function formatarPeriodo(inicioIso: string, fimIso: string) {
    const i = new Date(inicioIso);
    const f = new Date(fimIso);
    return data(i) === data(f)
        ? `${data(i)} · ${hora(i)} às ${hora(f)}`
        : `${data(i)} ${hora(i)} às ${data(f)} ${hora(f)}`;
}

/** Reserva de sala que ainda não passou pela etapa do SENAI (US-16): a WEG não pode aprovar. */
export const aguardandoSenai = (r: ReservaAprovacao) =>
    r.tipo === "SALA" && r.status === "PENDING_SENAI";

export const descreverSolicitante = (r: ReservaAprovacao) =>
    [r.solicitanteNome, r.solicitanteCargo, r.finalidade].filter(Boolean).join(" · ");