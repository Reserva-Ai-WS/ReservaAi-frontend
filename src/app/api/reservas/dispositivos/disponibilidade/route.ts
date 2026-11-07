import { apiFetch } from "@/lib/api";
import { CATEGORIA } from "@/features/reservas/contrato";
import { problema, repassar } from "@/server/http";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    const tipo = searchParams.get("tipo") ?? "";
    const categoria = CATEGORIA[tipo as keyof typeof CATEGORIA];
    if (!categoria) return problema(400, "Requisição inválida", "Tipo de dispositivo inválido.");

    const consulta = new URLSearchParams({ deviceCategory: categoria });
    const inicio = searchParams.get("startAt");
    const fim = searchParams.get("endAt");
    if (inicio && fim) {
        consulta.set("startAt", inicio);
        consulta.set("endAt", fim);
    }

    return repassar(await apiFetch(`/reserves/devices/available?${consulta}`));
}
