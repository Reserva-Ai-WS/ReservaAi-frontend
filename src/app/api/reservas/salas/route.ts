import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { requestSala } from "@/features/reservas/contrato";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

export async function POST(request: Request) {
    let dados: Record<string, string>;
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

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

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}