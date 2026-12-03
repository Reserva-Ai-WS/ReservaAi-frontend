import { apiFetch } from "@/lib/api";
import { CATEGORIA, requestDispositivo } from "@/features/reservas/contrato";
import type { TipoDispositivo } from "@/features/reservas/novaReservaDispositivo";
import { corpoInvalido, lerJson, problema, repassar } from "@/server/http";

export async function POST(request: Request) {
    const dados = await lerJson<Record<string, string | number>>(request);
    if (!dados) return corpoInvalido();

    const tipo = String(dados.tipo) as TipoDispositivo;
    if (!(tipo in CATEGORIA)) return problema(400, "Requisição inválida", "Tipo de dispositivo inválido.");

    const res = await apiFetch("/reserves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestDispositivo({
            tipo,
            quantidade: Number(dados.quantidade),
            data: String(dados.data),
            horaInicio: String(dados.horaInicio),
            horaFim: String(dados.horaFim),
            justificativa: String(dados.justificativa),
        })),
    });

    return repassar(res);
}
