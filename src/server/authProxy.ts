import { NextResponse } from "next/server";
import * as process from "node:process";
import { corpoInvalido, lerJson } from "@/server/http";
import { cabecalhoDeOrigem } from "@/server/origem";

function ipDoCliente(request: Request): string {
    const daPlataforma = request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-real-ip");
    if (daPlataforma) return daPlataforma.trim();

    const encaminhados = (request.headers.get("x-forwarded-for") ?? "")
        .split(",")
        .map((ip) => ip.trim())
        .filter(Boolean);
    return encaminhados[encaminhados.length - 1] ?? "";
}

export function cabecalhosDoCliente(request: Request): Record<string, string> {
    const ip = ipDoCliente(request);
    return ip ? { "X-Forwarded-For": ip } : {};
}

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
        mensagem = "";
    }
    return NextResponse.json({ error: mensagem || "Não foi possível concluir a operação." }, { status: res.status });
}
