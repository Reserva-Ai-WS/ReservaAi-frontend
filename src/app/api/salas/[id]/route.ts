import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    if ((await cookies()).get("role")?.value !== "WEG") {
        return NextResponse.json(
            { title: "Acesso negado", status: 403, detail: "Somente o perfil WEG pode remover salas." },
            { status: 403 },
        );
    }

    const { id } = await params;
    const res = await apiFetch(`/rooms/${encodeURIComponent(id)}`, { method: "DELETE" });

    if (res.ok) return new NextResponse(null, { status: 204 });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}
