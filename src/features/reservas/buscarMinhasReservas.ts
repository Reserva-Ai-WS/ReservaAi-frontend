import type { Reserva, StatusReserva, TipoReserva } from "./types";
import { lerProblema, mensagemDe } from "@/lib/problem";

const BASE_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "";

type Bruto = Record<string, unknown>;

const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const numero = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const primeiro = (o: Bruto, ...chaves: string[]) => chaves.map((k) => o[k]).find((v) => v !== undefined && v !== null);

const STATUS: Record<string, StatusReserva> = {
    PENDING: "PENDENTE", PENDENTE: "PENDENTE",
    APPROVED: "APROVADA", APROVADA: "APROVADA",
    REJECTED: "RECUSADA", DENIED: "RECUSADA", RECUSADA: "RECUSADA",
    CANCELED: "CANCELADA", CANCELLED: "CANCELADA", CANCELADA: "CANCELADA",
};

const ROTULO_DISPOSITIVO: Record<Exclude<TipoReserva, "SALA">, string> = {
    TABLET: "Tablet", NOTEBOOK: "Notebook", HEADPHONE: "Fone de Ouvido",
};

function tipoDe(r: Bruto): TipoReserva | null {
    const categoria = texto(primeiro(r, "deviceCategory", "category", "device", "type"))?.toUpperCase();
    if (categoria === "TABLET" || categoria === "NOTEBOOK" || categoria === "HEADPHONE") return categoria;
    if (r.roomId != null || r.room != null || categoria === "ROOM" || categoria === "SALA") return "SALA";
    return null;
}

export function paraReserva(r: Bruto): Reserva | null {
    const id = primeiro(r, "id", "reservationId");
    const tipo = tipoDe(r);
    const inicio = texto(primeiro(r, "startAt", "start"));
    const fim = texto(primeiro(r, "endAt", "end"));
    if (id == null || !tipo || !inicio || !fim) return null;

    const status = STATUS[String(primeiro(r, "status") ?? "").toUpperCase()] ?? "PENDENTE";
    const sala = (r.room && typeof r.room === "object" ? (r.room as Bruto) : {}) as Bruto;
    const local = texto(primeiro(sala, "location", "name")) ?? texto(primeiro(r, "roomLocation", "roomName", "location"));

    const nome = tipo === "SALA" ? (local ?? "Sala") : ROTULO_DISPOSITIVO[tipo];

    return {
        id: String(id),
        tipo,
        nome,
        item: nome,
        quantidade: tipo === "SALA" ? null : (numero(r.quantity) ?? 1),
        inicio,
        fim,
        status,
        finalidade: texto(primeiro(r, "purpose")),
        motivoRecusa: texto(primeiro(r, "rejectionReason", "refusalReason", "reason")),
        solicitadaEm: texto(primeiro(r, "createdAt", "requestedAt")) ?? inicio,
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
        const lista = Array.isArray(json) ? json : ((json as { content?: unknown })?.content ?? []);
        const reservas = (lista as Bruto[])
            .map(paraReserva)
            .filter((r): r is Reserva => r !== null)
            .sort((a, b) => b.inicio.localeCompare(a.inicio));

        return { reservas, erro: null };
    } catch {
        return { reservas: [], erro: "Não foi possível conectar ao servidor. Tente novamente em instantes." };
    }
}