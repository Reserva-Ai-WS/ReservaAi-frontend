import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { CATEGORIA } from "@/features/reservas/contrato";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    const tipo = searchParams.get("tipo") ?? "";
    const categoria = CATEGORIA[tipo as keyof typeof CATEGORIA];
    if (!categoria) {
        return NextResponse.json(
            { title: "Requisição inválida", status: 400, detail: "Tipo de dispositivo inválido." },
            { status: 400 },
        );
    }

    const consulta = new URLSearchParams({ deviceCategory: categoria });
    const inicio = searchParams.get("startAt");
    const fim = searchParams.get("endAt");
    if (inicio && fim) {
        consulta.set("startAt", inicio);
        consulta.set("endAt", fim);
    }

    const res = await apiFetch(`/reserves/devices/available?${consulta}`);

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}
