import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";


const endpointBack = (id: string) => `/salas/${encodeURIComponent(id)}`;

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {

    if ((await cookies()).get("role")?.value !== "WEG") {
        return problema(403, "Acesso negado", "Somente o Funcionário WEG pode alterar salas.");
    }

    let dados: { disponivel?: unknown };
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }
    if (typeof dados.disponivel !== "boolean") {
        return problema(400, "Requisição inválida", "Informe se a sala está disponível ou indisponível.");
    }

    const { id } = await params;

    const res = await apiFetch(endpointBack(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available: dados.disponivel }),
    });

    if (res.ok) return new NextResponse(null, { status: 204 });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    if ((await cookies()).get("role")?.value !== "WEG") {
        return NextResponse.json(
            {title: "Acesso negado", status: 403, detail: "Somente o perfil WEG pode remover salas."},
            {status: 403},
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