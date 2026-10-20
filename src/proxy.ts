import { NextResponse, type NextRequest } from "next/server";

const sessaoCookie = "reserva-ai-token";
const rotasPublicas = ["/login"];

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const token = request.cookies.has(sessaoCookie);
    const publica = rotasPublicas.includes(pathname);

    if (!token && !publica) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    if (token && publica) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};