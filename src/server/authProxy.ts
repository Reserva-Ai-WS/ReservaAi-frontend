import { NextResponse } from "next/server";
import * as process from "node:process";
import { corpoInvalido, lerJson } from "@/server/http";
import { cabecalhoDeOrigem } from "@/server/origem";

// Address of the browser, forwarded to the backend so it can limit wrong attempts per address.
export function cabecalhosDoCliente(request: Request): Record<string, string> {
    const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";
    return ip ? { "X-Forwarded-For": ip } : {};
}

// Forwards a public auth call to the backend and answers `{ error }` with the backend status on failure.
export async function encaminharAuth(request: Request, caminho: string, campos: readonly string[]) {
    const dados = await lerJson<Record<string, unknown>>(request);
    if (!dados) return corpoInvalido();

    const res = await fetch(`${process.env.API_URL}${caminho}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...cabecalhosDoCliente(request), ...(await cabecalhoDeOrigem()) },
        body: JSON.stringify(Object.fromEntries(campos.map((c) => [c, dados[c]]))),
    });

    if (res.ok) return NextResponse.json({ ok: true });

    let mensagem = "";
    try {
        const corpo = (await res.json()) as { message?: unknown };
        if (typeof corpo.message === "string") mensagem = corpo.message.replace(/^[A-Za-z]+:\s*/, "");
    } catch {
        // body without JSON: the generic message is used
    }
    return NextResponse.json({ error: mensagem || "Não foi possível concluir a operação." }, { status: res.status });
}
