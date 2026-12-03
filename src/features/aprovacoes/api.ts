import { apiFetch } from "@/lib/api";
import { lerProblema, mensagemDe } from "@/lib/problem";
import type { TipoReserva } from "@/features/reservas/types";
import type { ReservaAprovacao } from "./types";

const ENDPOINT = {
    pendentes: "/reserves/pending",
    aprovadas: "/reserves/approved",
} as const;

interface ReservaDoBack {
    id: string;
    requesterName?: string;
    requesterRole?: string | null;
    roomId: string | null;
    roomName?: string | null;
    deviceCategory: string | null;
    quantity: number;
    startAt: string;
    endAt: string;
    purpose: string | null;
    preApprovedBySenai?: boolean;
    status?: string | null;
}

const ROTULO_CARGO: Record<string, string> = {
    WEG: "WEG",
    SENAI: "SENAI",
    MANAGEMENT: "Gestão",
};

const ROTULO_DISPOSITIVO: Record<string, string> = {
    TABLET: "Tablet",
    NOTEBOOK: "Notebook",
    HEADPHONE: "Fone de Ouvido",
};

function paraAprovacao(r: ReservaDoBack): ReservaAprovacao {
    const sala = r.roomId !== null;
    return {
        id: r.id,
        tipo: (sala ? "SALA" : r.deviceCategory) as TipoReserva,
        recurso: sala ? (r.roomName ?? "Sala") : (ROTULO_DISPOSITIVO[r.deviceCategory ?? ""] ?? r.deviceCategory ?? "Dispositivo"),
        quantidade: sala ? null : r.quantity,
        inicio: r.startAt,
        fim: r.endAt,
        solicitanteNome: r.requesterName ?? "—",
        solicitanteCargo: r.requesterRole ? (ROTULO_CARGO[r.requesterRole] ?? r.requesterRole) : null,
        finalidade: r.purpose,
        preAprovadaSenai: r.preApprovedBySenai ?? false,
        status: r.status ?? null,
    };
}

export interface Resultado {
    dados: ReservaAprovacao[];
    erro: string | null;
}

async function carregar(path: string, padrao: string): Promise<Resultado> {
    try {
        const res = await apiFetch(path);
        if (!res.ok) return { dados: [], erro: mensagemDe(await lerProblema(res), padrao) };
        return { dados: ((await res.json()) as ReservaDoBack[]).map(paraAprovacao), erro: null };
    } catch {
        return { dados: [], erro: "Não foi possível conectar ao servidor. Tente novamente em instantes." };
    }
}

export const buscarPendentes = () =>
    carregar(ENDPOINT.pendentes, "Não foi possível carregar as reservas pendentes.");

export const buscarAprovadas = () =>
    carregar(ENDPOINT.aprovadas, "Não foi possível carregar as reservas aprovadas.");
