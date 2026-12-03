export function expiracaoDoToken(token: string): number | null {
    const partes = token.split(".");
    if (partes.length !== 3) return null;

    try {
        const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
        const binario = atob(base64);
        const json = decodeURIComponent(
            Array.from(binario, (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")
        );
        const { exp } = JSON.parse(json) as { exp?: unknown };

        return typeof exp === "number" ? exp * 1000 : null;
    } catch {
        return null;
    }
}

export function tokenExpirado(token: string, agora: number = Date.now()): boolean {
    const expiraEm = expiracaoDoToken(token);
    return expiraEm !== null && expiraEm <= agora;
}
