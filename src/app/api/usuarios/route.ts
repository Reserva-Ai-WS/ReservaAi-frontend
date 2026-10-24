import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

const ENDPOINT_BACK = "/usuarios/register";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });


export async function POST(request: Request) {

    if ((await cookies()).get("role")?.value !== "ADMIN") {
        return problema(403, "Acesso negado", "Somente administradores podem cadastrar usuários.");
    }

    let dados: Record<string, string>;
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

    const res = await apiFetch(ENDPOINT_BACK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({
            registration: dados.registration,
            name: dados.name,
            email: dados.email,
            role: dados.role,
            passwordHash: dados.password,
            createdAt: new Date().toISOString().slice(0, 19),
        }),
    });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}