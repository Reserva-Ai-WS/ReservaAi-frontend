import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { SEGMENTO_API } from "@/features/reservas/utils";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    const tipo = searchParams.get("tipo") ?? "";
    const segmento = tipo === "SALA" ? undefined : SEGMENTO_API[tipo as keyof typeof SEGMENTO_API];
    if (!segmento) {
        return NextResponse.json(
            { title: "Requisição inválida", status: 400, detail: "Tipo de dispositivo inválido." },
            { status: 400 },
        );
    }

    const consulta = new URLSearchParams();
    const inicio = searchParams.get("startTime");
    const fim = searchParams.get("endTime");
    if (inicio && fim) {
        consulta.set("startTime", inicio);
        consulta.set("endTime", fim);
    }
    const query = consulta.toString();

    const res = await apiFetch(`/reservas/${segmento}/disponibilidade${query ? `?${query}` : ""}`);

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}