export type ResultadoLogin = "ok" | "invalido" | "troca-senha" | "bloqueado";

export async function autenticar(credenciais: Record<string, FormDataEntryValue>): Promise<ResultadoLogin> {
    const res = await fetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credenciais),
    });
    if (res.ok) return "ok";
    if (res.status === 428) return "troca-senha";
    return res.status === 429 ? "bloqueado" : "invalido";
}

export async function login(credenciais: Record<string, FormDataEntryValue>): Promise<boolean> {
    return (await autenticar(credenciais)) === "ok";
}

export interface PrimeiroAcesso {
    username: string;
    temporaryPassword: string;
    newPassword: string;
}

export type ResultadoPrimeiroAcesso = { ok: true } | { ok: false; status: number; mensagem: string };

export async function definirPrimeiraSenha(dados: PrimeiroAcesso): Promise<ResultadoPrimeiroAcesso> {
    const res = await fetch("/api/auth/first-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
    });
    if (res.ok) return { ok: true };

    let mensagem = "";
    try {
        mensagem = ((await res.json()) as { error?: string }).error ?? "";
    } catch {
        // body without JSON
    }
    return { ok: false, status: res.status, mensagem };
}

async function postar(url: string, corpo: unknown): Promise<ResultadoPrimeiroAcesso> {
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
    });
    if (res.ok) return { ok: true };

    let mensagem = "";
    try {
        mensagem = ((await res.json()) as { error?: string }).error ?? "";
    } catch {
        // body without JSON
    }
    return { ok: false, status: res.status, mensagem };
}

export const pedirCodigo = (username: string) => postar("/api/auth/forgot-password", { username });

export const verificarCodigo = (username: string, code: string) =>
    postar("/api/auth/forgot-password/verify", { username, code });

export const redefinirComCodigo = (username: string, code: string, newPassword: string) =>
    postar("/api/auth/forgot-password/reset", { username, code, newPassword });

function limiteDeTempo(ms: number): AbortSignal | undefined {
    return typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(ms)
        : undefined;
}

export async function logout(): Promise<boolean> {
    try {
        const res = await fetch("/api/auth/logout", { method: "POST", signal: limiteDeTempo(8000) });
        return res.ok;
    } catch {
        return false;
    }
}
