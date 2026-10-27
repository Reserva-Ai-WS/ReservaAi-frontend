import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { SEGMENTO_API } from "@/features/reservas/utils";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

export async function POST(request: Request) {
    let dados: Record<string, string | number>;
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

    const tipo = String(dados.tipo);
    const segmento = tipo === "SALA" ? undefined : SEGMENTO_API[tipo as keyof typeof SEGMENTO_API];
    if (!segmento) return problema(400, "Requisição inválida", "Tipo de dispositivo inválido.");

    const res = await apiFetch(`/reservas/${segmento}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            quantity: Number(dados.quantidade),
            startTime: `${dados.data}T${dados.horaInicio}:00`,
            endTime: `${dados.data}T${dados.horaFim}:00`,
            purpose: dados.justificativa,
        }),
    });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}