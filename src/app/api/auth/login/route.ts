import { NextResponse } from "next/server";
import * as process from "node:process";

export async function POST(request: Request) {

    const res = await fetch(`${process.env.API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text()
    });

    if (!res.ok) return NextResponse.json({}, {status: 401});

    const {token, role} = await res.json();
    console.log(token, role);

    const response = NextResponse.json({ok: true});
    response.cookies.set("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8,
    });

    response.cookies.set("role", role, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8,
    });

    return response;
}