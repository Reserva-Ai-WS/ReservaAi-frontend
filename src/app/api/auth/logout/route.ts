import { NextResponse } from "next/server";

const TEMPO_LIMITE_BACKEND_MS = 3000;

function tokenDoCookie(cabecalho: string | null): string | null {
    if (!cabecalho) return null;
    for (const parte of cabecalho.split(";")) {
        const [nome, ...valor] = parte.trim().split("=");
        if (nome === "token" && valor.length > 0) return decodeURIComponent(valor.join("="));
    }
    return null;
}

export async function POST(request: Request) {
    const token = tokenDoCookie(request.headers.get("cookie"));

    if (token) {
        await fetch(`${process.env.API_URL}/auth/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(TEMPO_LIMITE_BACKEND_MS),
        }).catch(() => undefined);
    }

    const resposta = NextResponse.json({ ok: true });
    resposta.cookies.delete("token");
    resposta.cookies.delete("role");
    return resposta;
}
