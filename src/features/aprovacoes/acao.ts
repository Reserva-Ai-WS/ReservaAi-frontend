import { exigirOk } from "@/lib/problem";
import { SEGMENTO_API } from "@/features/reservas/utils";
import type { AcaoReserva, ReservaAprovacao } from "./types";
import { CAMINHO_ACAO } from "./utils";

export async function executarAcaoReserva(
    reserva: Pick<ReservaAprovacao, "id" | "tipo">,
    acao: AcaoReserva,
    motivo?: string,
): Promise<void> {
    const res = await fetch(`/api/reservas/${SEGMENTO_API[reserva.tipo]}/${encodeURIComponent(reserva.id)}/${CAMINHO_ACAO[acao]}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(acao === "RECUSAR" ? { motivo: motivo?.trim() } : {}),
    });
    await exigirOk(res, "Não foi possível concluir a ação.");
}
