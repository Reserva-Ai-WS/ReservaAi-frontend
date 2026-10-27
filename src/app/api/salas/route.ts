import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

const repassarResposta = async (res: Response) =>
    new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });

export async function GET() {
    return repassarResposta(await apiFetch("/rooms"));
}

export async function POST(request: Request) {
    if ((await cookies()).get("role")?.value !== "WEG") {
        return problema(403, "Acesso negado", "Somente o perfil WEG pode cadastrar salas.");
    }

    let dados: { capacity?: number; location?: string };
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

    const res = await apiFetch("/rooms/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            capacity: dados.capacity,
            location: dados.location,
        }),
    });

    return repassarResposta(res);
}
