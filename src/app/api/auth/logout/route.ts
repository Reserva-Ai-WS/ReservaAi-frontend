import { NextResponse } from "next/server";

export async function POST() {
    const res = await fetch(`${process.env.API_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
    });

    const response = NextResponse.json({ok: true});

    const cookiesHeader = res.headers.get("set-cookie");
    if (cookiesHeader) {
        response.headers.append("Set-Cookie", cookiesHeader);
    }

    return response;
}