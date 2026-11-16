import { NextResponse } from "next/server";
import * as process from "node:process";
import { corpoInvalido, lerJson } from "@/server/http";

// Forwards a public auth call to the backend and answers `{ error }` with the backend status on failure.
export async function encaminharAuth(request: Request, caminho: string, campos: readonly string[]) {
    const dados = await lerJson<Record<string, unknown>>(request);
    if (!dados) return corpoInvalido();

    const res = await fetch(`${process.env.API_URL}${caminho}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
