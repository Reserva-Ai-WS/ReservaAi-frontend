import { NextResponse, type NextRequest } from "next/server";
import { tokenExpirado } from "@/lib/auth/sessao";

export function proxy(request: NextRequest) {
    const token = request.cookies.get("token")?.value;
    const expirado = token !== undefined && tokenExpirado(token);
    const logado = token !== undefined && !expirado;
    const isAdmin = request.cookies.get("role")?.value === "ADMIN";
    const path = request.nextUrl.pathname;

    const limparSessao = <T extends NextResponse>(resposta: T): T => {
        if (expirado) {
            resposta.cookies.delete("token");
            resposta.cookies.delete("role");
        }
        return resposta;
    };

    const ir = (destino: string) =>
        limparSessao(NextResponse.redirect(new URL(destino, request.url)));

    if (!logado) {
        if (path !== "/login") return ir("/login");
        return expirado ? limparSessao(NextResponse.next()) : undefined;
    }

    const inicio = isAdmin ? "/usuarios" : "/";

    if (path === "/login") return ir(inicio);
    if (isAdmin && path !== "/usuarios") return ir("/usuarios");
    if (!isAdmin && path === "/usuarios") return ir("/");
}

export const config = {
    matcher: ["/((?!api|_next|.*\\..*).*)"],
};
