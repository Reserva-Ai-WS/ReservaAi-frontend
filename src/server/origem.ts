import { headers } from "next/headers";

// Address the person is using in the browser (e.g. http://localhost:3001 or https://app.viniciuszick.com.br).
// The backend receives it in X-App-Origin so the links in e-mails go back to the same site.
// The backend only accepts origins that are on its own allowlist.
// Outside a request (tests, scripts) there are no headers, so it answers "" and no header is sent.
export async function origemDoNavegador(): Promise<string> {
    try {
        const h = await headers();

        const origin = h.get("origin");
        if (origin) return origin;

        const host = h.get("x-forwarded-host") ?? h.get("host");
        if (!host) return "";

        const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
        return `${proto}://${host}`;
    } catch {
        return "";
    }
}

export async function cabecalhoDeOrigem(): Promise<Record<string, string>> {
    const origem = await origemDoNavegador();
    return origem ? { "X-App-Origin": origem } : {};
}
