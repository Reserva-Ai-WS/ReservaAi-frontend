import { apiFetch } from "@/lib/api";
import { corpoInvalido, exigirPerfil, lerJson, repassar } from "@/server/http";

export async function GET() {
    return repassar(await apiFetch("/rooms"));
}

export async function POST(request: Request) {
    const negado = await exigirPerfil(["WEG"], "Somente o perfil WEG pode cadastrar salas.");
    if (negado) return negado;

    const dados = await lerJson<{ capacity?: number; location?: string }>(request);
    if (!dados) return corpoInvalido();

    const res = await apiFetch("/rooms/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ capacity: dados.capacity, location: dados.location }),
    });

    return repassar(res);
}
