import type { ProblemDetails, Reserva, StatusReserva, TipoReserva } from "./types";

const FUSO = "America/Sao_Paulo";

/** DELETE /api/v1/reservas/{segmento}/{id} */
export const SEGMENTO_API: Record<TipoReserva, string> = {
    SALA: "salas",
    TABLET: "tablets",
    NOTEBOOK: "notebooks",
    HEADPHONE: "headphones",
};

export const STATUS_INFO: Record<StatusReserva, { label: string; classe: string }> = {
    PENDENTE: { label: "Pendente", classe: "bg-amber-100 text-amber-800" },
    APROVADA: { label: "Aprovada", classe: "bg-emerald-100 text-emerald-800" },
    RECUSADA: { label: "Recusada", classe: "bg-red-100 text-red-800" },
    CANCELADA: { label: "Cancelada", classe: "bg-slate-200 text-slate-700" },
};

export type Aba = "TODAS" | "SALAS" | "DISPOSITIVOS";
export type Periodo = "TODOS" | "HOJE" | "7DIAS" | "MES";

export const ehSala = (r: Reserva) => r.tipo === "SALA";
export const rotuloTipo = (r: Reserva) => (ehSala(r) ? "Sala" : "Dispositivo");
export const podeCancelar = (r: Reserva) => {
    if (r.status !== "PENDENTE" && r.status !== "APROVADA") return false;
    return ehDiaOuFuturo(r.inicio);
};

function ehDiaOuFuturo(iso: string) {
    const reserva = new Date(new Date(iso).toLocaleString("en-US", { timeZone: FUSO }));
    const hoje = new Date(new Date().toLocaleString("en-US", { timeZone: FUSO }));
    reserva.setHours(0, 0, 0, 0);
    hoje.setHours(0, 0, 0, 0);
    return reserva >= hoje;
}

export function formatarDataHora(iso: string) {
    const d = new Date(iso);
    const data = d.toLocaleDateString("pt-BR", { timeZone: FUSO });
    const hora = d.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
    return `${data} ${hora}`;
}

const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function dentroDoPeriodo(iso: string, periodo: Periodo, agora: Date) {
    if (periodo === "TODOS") return true;
    const d = new Date(iso);
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    if (periodo === "HOJE") return d.toDateString() === agora.toDateString();
    if (periodo === "7DIAS") {
        const limite = new Date(hoje);
        limite.setDate(limite.getDate() + 7);
        return d >= hoje && d <= limite;
    }
    return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
}

export function filtrar(reservas: Reserva[], f: { aba: Aba; busca: string; periodo: Periodo }) {
    const termo = normalizar(f.busca.trim());
    const agora = new Date();

    return reservas.filter((r) => {
        if (f.aba === "SALAS" && !ehSala(r)) return false;
        if (f.aba === "DISPOSITIVOS" && ehSala(r)) return false;
        if (!dentroDoPeriodo(r.inicio, f.periodo, agora)) return false;
        if (!termo) return true;
        return normalizar([r.nome, r.item, rotuloTipo(r), STATUS_INFO[r.status].label].join(" ")).includes(termo);
    });
}

export async function lerProblema(res: Response): Promise<ProblemDetails> {
    try {
        return (await res.json()) as ProblemDetails;
    } catch {
        return {};
    }
}

export const mensagemDe = (p: ProblemDetails, padrao: string) => p.detail ?? p.title ?? p.message ?? padrao;