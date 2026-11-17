import { apiFetch } from "@/lib/api";
import { corpoInvalido, exigirPerfil, lerJson, problema, repassar } from "@/server/http";

const ENDPOINT_BACK = "/users";

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const negado = await exigirPerfil(["ADMIN"], "Somente administradores podem alterar usuários.");
    if (negado) return negado;

    const { id } = await params;
    if (!id) return problema(400, "Requisição inválida", "Informe o identificador do usuário.");

    const dados = await lerJson<Record<string, string>>(request);
    if (!dados) return corpoInvalido();

    const res = await apiFetch(`${ENDPOINT_BACK}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            registration: dados.registration,
            name: dados.name,
            email: dados.email,
            role: dados.role,
        }),
    });

    return repassar(res);
}

export async function PUT(
    request: Request,
    context: { params: Promise<{ id: string }> },
) {
    return PATCH(request, context);
}
