import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const consulta = new URLSearchParams({
        startAt: searchParams.get("startAt") ?? "",
        endAt: searchParams.get("endAt") ?? "",
    });

    const res = await apiFetch(`/reserves/rooms/available?${consulta}`);

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}
