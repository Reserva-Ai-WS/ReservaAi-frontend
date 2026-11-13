import { NextResponse } from "next/server";

export async function POST(request: Request) {
    await fetch(`${process.env.API_URL}/auth/logout`, {
        method: "POST",
        headers: { cookie: request.headers.get("cookie") ?? "" },
    }).catch(() => undefined);

    const resposta = NextResponse.redirect(new URL("/login", request.url), 303);
    resposta.cookies.delete("token");
    resposta.cookies.delete("role");
    return resposta;
}