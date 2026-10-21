import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { CAMINHO_ACAO, ROLES_APROVADORES } from "@/features/aprovacoes/utils";
import { SEGMENTO_API } from "@/features/reservas/utils";

const SEGMENTOS = new Set(Object.values(SEGMENTO_API));
const ACOES = new Set(Object.values(CAMINHO_ACAO));

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ tipo: string; id: string; acao: string }> },
) {

    const role = (await cookies()).get("role")?.value ?? "";
    if (!ROLES_APROVADORES.includes(role)) {
        return problema(403, "Acesso negado", "Você não tem permissão para esta ação.");
    }

    const { tipo, id, acao } = await params;
    if (!SEGMENTOS.has(tipo) || !ACOES.has(acao)) {
        return problema(400, "Requisição inválida", "Tipo de reserva ou ação inválidos.");
    }

    let corpo = "{}";
    try {
        corpo = JSON.stringify(await request.json());
    } catch {}

    const res = await apiFetch(`/reservas/${tipo}/${encodeURIComponent(id)}/${acao}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: corpo,
    });

    if (res.ok) return new NextResponse(null, { status: 204 });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}