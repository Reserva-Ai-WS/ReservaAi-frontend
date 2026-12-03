import type { Reserva, StatusReserva, TipoReserva } from "./types";
import { lerProblema, mensagemDe } from "@/lib/problem";

const BASE_URL = process.env.API_URL ?? "";

type Bruto = Record<string, unknown>;

const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const numero = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

const STATUS: Record<string, StatusReserva> = {
    PENDING_SENAI: "PENDENTE",
    PENDING_WEG: "PENDENTE",
    APPROVED: "APROVADA",
    COMPLETED: "APROVADA",
    REJECTED: "RECUSADA",
    CANCELLED: "CANCELADA",
};

const ROTULO_DISPOSITIVO: Record<Exclude<TipoReserva, "SALA">, string> = {
    TABLET: "Tablet", NOTEBOOK: "Notebook", HEADPHONE: "Fone de Ouvido",
};

function tipoDe(r: Bruto): TipoReserva | null {
    const categoria = texto(r.deviceCategory)?.toUpperCase();
    if (categoria === "TABLET" || categoria === "NOTEBOOK" || categoria === "HEADPHONE") return categoria;
    if (categoria) return null;
    return r.roomId != null ? "SALA" : null;
}

export function paraReserva(r: Bruto): Reserva | null {
    const id = r.id;
    const tipo = tipoDe(r);
    const inicio = texto(r.startAt);
    const fim = texto(r.endAt);
    if (id == null || !tipo || !inicio || !fim) return null;

    const status = STATUS[String(r.status ?? "").toUpperCase()] ?? "PENDENTE";
    const nome = tipo === "SALA" ? (texto(r.roomName) ?? "Sala") : ROTULO_DISPOSITIVO[tipo];

    return {
        id: String(id),
        tipo,
        nome,
        item: nome,
        quantidade: tipo === "SALA" ? null : (numero(r.quantity) ?? 1),
        inicio,
        fim,
        status,
        finalidade: texto(r.purpose),
        motivoRecusa: texto(r.rejectionReason),
        solicitadaEm: texto(r.createdAt) ?? inicio,
    };
}

export async function buscarMinhasReservas(token: string | undefined): Promise<{ reservas: Reserva[]; erro: string | null }> {
    if (!token) return { reservas: [], erro: "Sua sessão expirou. Entre novamente para continuar." };

    try {
        const res = await fetch(`${BASE_URL}/reserves/my-reservations`, {
            headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            cache: "no-store",
        });

        if (!res.ok) {
            return { reservas: [], erro: mensagemDe(await lerProblema(res), "Não foi possível carregar suas reservas.") };
        }

        const json = (await res.json()) as unknown;
        const lista = Array.isArray(json) ? (json as Bruto[]) : [];
        const reservas = lista
            .map(paraReserva)
            .filter((r): r is Reserva => r !== null)
            .sort((a, b) => b.inicio.localeCompare(a.inicio));

        return { reservas, erro: null };
    } catch {
        return { reservas: [], erro: "Não foi possível conectar ao servidor. Tente novamente em instantes." };
    }
}
