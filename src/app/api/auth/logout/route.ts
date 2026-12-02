import { NextResponse } from "next/server";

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
        }).catch(() => undefined);
    }

    const resposta = NextResponse.redirect(new URL("/login", request.url), 303);
    resposta.cookies.delete("token");
    resposta.cookies.delete("role");
    return resposta;
}
