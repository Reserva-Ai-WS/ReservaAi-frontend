import { NextResponse } from "next/server";
import * as process from "node:process";
import { corpoInvalido, lerJson } from "@/server/http";
import { cabecalhosDoCliente } from "@/server/authProxy";
import { cabecalhoDeOrigem } from "@/server/origem";

type Corpo = { username?: string; temporaryPassword?: string; newPassword?: string };

// POST /api/auth/first-access -> POST /auth/first-access (backend)
// Replaces the provisional password and, on success, copies the login cookies of the backend.
export async function POST(request: Request) {
    const dados = await lerJson<Corpo>(request);
    if (!dados) return corpoInvalido();

    const res = await fetch(`${process.env.API_URL}/auth/first-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...cabecalhosDoCliente(request), ...(await cabecalhoDeOrigem()) },
        body: JSON.stringify({
            username: dados.username,
            temporaryPassword: dados.temporaryPassword,
            newPassword: dados.newPassword,
        }),
    });

    if (!res.ok) {
        let mensagem = "";
        try {
            const corpo = (await res.json()) as { message?: unknown };
            if (typeof corpo.message === "string") mensagem = corpo.message.replace(/^[A-Za-z]+:\s*/, "");
        } catch {
            // body without JSON: the generic message below is used
        }
        return NextResponse.json(
            { error: mensagem || "Não foi possível definir a nova senha." },
            { status: res.status },
        );
    }

    const resposta = NextResponse.json({ ok: true });

    res.headers.getSetCookie().forEach((cookie) => {
        resposta.headers.append("set-cookie", cookie);
    });

    return resposta;
}
