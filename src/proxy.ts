import { NextResponse, type NextRequest } from "next/server";

const rotasPublicas = ["/login"];

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const token = request.cookies.get("token")?.value;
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
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};