import { apiFetch } from "@/lib/api";
import { corpoInvalido, exigirPerfil, lerJson, problema, repassarOuVazio } from "@/server/http";

type Contexto = { params: Promise<{ id: string }> };

const rotaDaSala = (id: string) => `/rooms/${encodeURIComponent(id)}`;

export async function PATCH(request: Request, { params }: Contexto) {
    const negado = await exigirPerfil(["WEG"], "Somente o Funcionário WEG pode alterar salas.");
    if (negado) return negado;

    const dados = await lerJson<{ disponivel?: unknown }>(request);
    if (!dados) return corpoInvalido();
    if (typeof dados.disponivel !== "boolean") {
        return problema(400, "Requisição inválida", "Informe se a sala está disponível ou indisponível.");
    }

    const { id } = await params;
    const res = await apiFetch(`${rotaDaSala(id)}/availability`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: dados.disponivel ? "AVAILABLE" : "UNAVAILABLE" }),
    });

    return repassarOuVazio(res);
}

export async function DELETE(_request: Request, { params }: Contexto) {
    const negado = await exigirPerfil(["WEG"], "Somente o perfil WEG pode remover salas.");
    if (negado) return negado;

    const { id } = await params;
    return repassarOuVazio(await apiFetch(rotaDaSala(id), { method: "DELETE" }));
}
