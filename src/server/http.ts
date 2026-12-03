import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const STATUS_SEM_CORPO = new Set([204, 205, 304]);

export const problema = (status: number, title: string, detail?: string) =>
    NextResponse.json(detail === undefined ? { title, status } : { title, status, detail }, { status });

export const corpoInvalido = () =>
    problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");

export async function lerJson<T>(request: Request): Promise<T | null> {
    try {
        return (await request.json()) as T;
    } catch {
        return null;
    }
}

export async function exigirPerfil(permitidos: readonly string[], mensagem: string): Promise<NextResponse | null> {
    const role = (await cookies()).get("role")?.value ?? "";
    return permitidos.includes(role) ? null : problema(403, "Acesso negado", mensagem);
}

export async function repassar(res: Response): Promise<NextResponse> {
    const corpo = STATUS_SEM_CORPO.has(res.status) ? null : await res.text();
    return new NextResponse(corpo, {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}

export async function repassarOuVazio(res: Response): Promise<NextResponse> {
    return res.ok ? new NextResponse(null, { status: 204 }) : repassar(res);
}
