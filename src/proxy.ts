import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
    const logado = request.cookies.has("token");
    const deslogado = request.nextUrl.pathname === "/login";

    if (!logado && !deslogado) return NextResponse.redirect(new URL("/login", request.url));
    if (logado && deslogado) return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};