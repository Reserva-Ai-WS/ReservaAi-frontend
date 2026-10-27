import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

const ENDPOINT_BACK = `/usuarios`;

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

    const res = await apiFetch(`${ENDPOINT_BACK}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({
            registration: dados.registration,
            name: dados.name,
            email: dados.email,
            role: dados.role,
            passwordHash: dados.password,
        }),
    });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}

export async function DELETE(request: Request) {
    if ((await cookies()).get("role")?.value !== "ADMIN") {
        return problema(403, "Acesso negado", "Somente administradores podem remover usuários.");
    }

    const email = new URL(request.url).searchParams.get("email");

    if (!email) {
        return problema(400, "Requisição inválida", "Informe o e-mail do usuário a ser removido.");
    }

    const res = await apiFetch(`${ENDPOINT_BACK}/${encodeURIComponent(email)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    // 204 must not have a body
    const body = res.status === 204 ? null : await res.text();

    return new NextResponse(body, {
        status: res.status,
        headers: {"Content-Type": res.headers.get("Content-Type") ?? "application/json"},
    });
}