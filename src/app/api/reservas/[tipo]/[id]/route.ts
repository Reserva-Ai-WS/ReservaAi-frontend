import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { SEGMENTO_API } from "@/features/reservas/utils";

const SEGMENTOS = new Set(Object.values(SEGMENTO_API));

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ tipo: string; id: string }> },
) {
    const { tipo, id } = await params;

    if (!SEGMENTOS.has(tipo)) {
        return NextResponse.json({ title: "Tipo de reserva inválido.", status: 400 }, { status: 400 });
    }

    const res = await apiFetch(`/reservas/${tipo}/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) return new NextResponse(null, { status: 204 });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}
