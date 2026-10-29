import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { CATEGORIA, requestDispositivo } from "@/features/reservas/contrato";
import type { TipoDispositivo } from "@/features/reservas/novaReservaDispositivo";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

export async function POST(request: Request) {
    let dados: Record<string, string | number>;
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

    const tipo = String(dados.tipo) as TipoDispositivo;
    if (!(tipo in CATEGORIA)) return problema(400, "Requisição inválida", "Tipo de dispositivo inválido.");

    const res = await apiFetch(`/reserves`, {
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

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}