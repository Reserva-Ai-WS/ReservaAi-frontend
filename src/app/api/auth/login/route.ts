import { NextResponse } from "next/server";
import * as process from "node:process";

export async function POST(request: Request) {

    const res = await fetch(`${process.env.API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text()
    });

    if (!res.ok) return NextResponse.json({error: "Falha na autenticação"}, {status: res.status});

    const resposta = NextResponse.json({ ok: res.ok });

    res.headers.getSetCookie().forEach((cookie) => {
        console.log(cookie);
        resposta.headers.append("set-cookie", cookie);
    });

    console.log(resposta);
    return resposta;
}