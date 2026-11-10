import { apiFetch } from "@/lib/api";
import { paraReserva } from "@/features/reservas/buscarMinhasReservas";
import type { ReservaDoDia } from "@/features/reservas/ModalReservasDia";
import type { SalaOpcao } from "@/features/reservas/novaReserva";

const ENDPOINT_RESERVAS_DO_MES = "/reserves/monthly";

export async function buscarReservasDoMes(salas: SalaOpcao[]): Promise<ReservaDoDia[]> {
    try {
        const res = await apiFetch(ENDPOINT_RESERVAS_DO_MES);
        if (!res.ok) return [];

        const json = (await res.json()) as unknown;
        const lista = (Array.isArray(json) ? json : ((json as { content?: unknown })?.content ?? [])) as Record<string, unknown>[];

        return lista.flatMap((bruto) => {
            const r = paraReserva(bruto);
            if (!r || r.status === "RECUSADA" || r.status === "CANCELADA") return [];

            const sala = salas.find((s) => String(s.id) === String(bruto.roomId));
            return [{
                id: r.id,
                tipo: r.tipo,
                nome: sala?.nome ?? r.nome,
                quantidade: r.quantidade ?? undefined,
                inicio: r.inicio,
                fim: r.fim,
            }];
        });
    } catch {
        return [];
    }
}
