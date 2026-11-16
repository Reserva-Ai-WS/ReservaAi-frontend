import { apiFetch } from "@/lib/api";
import { SEGMENTO_API } from "@/features/reservas/utils";
import { problema, repassarOuVazio } from "@/server/http";

const SEGMENTOS = new Set(Object.values(SEGMENTO_API));

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ tipo: string; id: string }> },
) {
    const { tipo, id } = await params;

    if (!SEGMENTOS.has(tipo)) return problema(400, "Tipo de reserva inválido.");

    // The backend cancels with PATCH (the reservation is kept with status CANCELLED)
    const recurso = tipo === "salas" ? "rooms" : "devices";
    return repassarOuVazio(await apiFetch(`/reserves/${recurso}/${encodeURIComponent(id)}`, { method: "PATCH" }));
}
