import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
    const logado = request.cookies.has("token");
    const isAdmin = request.cookies.get("role")?.value === "ADMIN";
    const path = request.nextUrl.pathname;

    const ir = (destino: string) => NextResponse.redirect(new URL(destino, request.url));

    if (!logado) return path === "/login" ? undefined : ir("/login");

    const inicio = isAdmin ? "/usuarios" : "/";

    if (path === "/login") return ir(inicio);
    if (isAdmin && path !== "/usuarios") return ir("/usuarios");
    if (!isAdmin && path === "/usuarios") return ir("/");
}

export const config = {
    matcher: ["/((?!api|_next|.*\\..*).*)"],
};