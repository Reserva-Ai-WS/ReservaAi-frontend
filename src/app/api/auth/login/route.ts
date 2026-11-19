import { NextResponse } from "next/server";
import * as process from "node:process";
import { cabecalhosDoCliente } from "@/server/authProxy";

export async function POST(request: Request) {

    const res = await fetch(`${process.env.API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...cabecalhosDoCliente(request) },
        body: await request.text()
    });

    // 428: the password is the provisional one, the user must choose a new one (first access)
    if (res.status === 428) return NextResponse.json({error: "Troca de senha obrigatória", trocaSenha: true}, {status: 428});

    // 429: too many wrong attempts, the account or the address is blocked for a while
    if (res.status === 429) {
        let mensagem = "Muitas tentativas de acesso. Tente novamente mais tarde.";
        try {
            const corpo = (await res.json()) as { message?: unknown };
            if (typeof corpo.message === "string") mensagem = corpo.message;
        } catch {
            // body without JSON: the generic message is used
        }
        const resposta429 = NextResponse.json({ error: mensagem, bloqueado: true }, { status: 429 });
        const espera = res.headers.get("retry-after");
        if (espera) resposta429.headers.set("Retry-After", espera);
        return resposta429;
    }

    if (!res.ok) return NextResponse.json({error: "Falha na autenticação"}, {status: res.status});

    const resposta = NextResponse.json({ ok: res.ok });

    res.headers.getSetCookie().forEach((cookie) => {
        resposta.headers.append("set-cookie", cookie);
    });

    return resposta;
}