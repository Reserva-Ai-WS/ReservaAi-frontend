import { apiFetch } from "@/lib/api";
import { requestSala } from "@/features/reservas/contrato";
import { corpoInvalido, lerJson, repassar } from "@/server/http";

export async function POST(request: Request) {
    const dados = await lerJson<Record<string, string>>(request);
    if (!dados) return corpoInvalido();

    const res = await apiFetch("/reserves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestSala({
            salaId: dados.salaId,
            data: dados.data,
            horaInicio: dados.horaInicio,
            horaFim: dados.horaFim,
            justificativa: dados.justificativa,
        })),
    });

    return repassar(res);
}
