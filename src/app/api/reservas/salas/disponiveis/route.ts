import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const consulta = new URLSearchParams({
        startTime: searchParams.get("startTime") ?? "",
        endTime: searchParams.get("endTime") ?? "",
    });

    const res = await apiFetch(`/reservas/salas/disponiveis?${consulta}`);

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}