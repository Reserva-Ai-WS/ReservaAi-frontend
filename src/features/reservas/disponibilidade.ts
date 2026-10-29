import { paraInstante } from "./contrato";
import type { TipoDispositivo } from "./novaReservaDispositivo";
import type { SalaOpcao } from "./novaReserva";

function periodo(data: string, inicio: string, fim: string) {
    return { startAt: paraInstante(data, inicio), endAt: paraInstante(data, fim) };
}

export async function consultarSalasDisponiveis(
    data: string, inicio: string, fim: string, signal?: AbortSignal,
): Promise<SalaOpcao[] | null> {
    const consulta = new URLSearchParams(periodo(data, inicio, fim));
    try {
        const res = await fetch(`/api/reservas/salas/disponiveis?${consulta}`, { signal });
        if (!res.ok) return null;
        const lista = (await res.json()) as { id: string; location: string }[];
        return lista.map((s) => ({ id: s.id, nome: s.location }));
    } catch {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        return null;
    }
}

export async function consultarDispositivosDisponiveis(
    tipo: TipoDispositivo, data: string, inicio: string, fim: string, signal?: AbortSignal,
): Promise<number | null> {
    const consulta = new URLSearchParams({ tipo });
    if (data && inicio && fim) {
        for (const [k, v] of Object.entries(periodo(data, inicio, fim))) consulta.set(k, v);
    }
    try {
        const res = await fetch(`/api/reservas/dispositivos/disponibilidade?${consulta}`, { signal });
        if (!res.ok) return null;
        const json = (await res.json()) as { available?: unknown };
        return typeof json.available === "number" ? json.available : null;
    } catch {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        return null;
    }
}
