import { NextResponse } from "next/server";
import * as process from "node:process";

export async function POST(request: Request) {

    const res = await fetch(`${process.env.API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text()
    });

    if (!res.ok) return NextResponse.json({error: "Falha na autenticação"}, {status: res.status});

    const response = NextResponse.json({ok: true});
    const cookiesHeader = res.headers.get("set-cookie");
    if (cookiesHeader) {
        response.headers.append("Set-Cookie", cookiesHeader);
    }

    return response;
}