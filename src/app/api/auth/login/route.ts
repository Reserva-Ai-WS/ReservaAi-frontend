import { NextResponse } from "next/server";
import * as process from "node:process";

export async function POST(request: Request) {

    const res = await fetch(`${process.env.API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text()
    });

    // 428: the password is the provisional one, the user must choose a new one (first access)
    if (res.status === 428) return NextResponse.json({error: "Troca de senha obrigatória", trocaSenha: true}, {status: 428});

    if (!res.ok) return NextResponse.json({error: "Falha na autenticação"}, {status: res.status});

    const resposta = NextResponse.json({ ok: res.ok });

    res.headers.getSetCookie().forEach((cookie) => {
        resposta.headers.append("set-cookie", cookie);
    });

    return resposta;
}