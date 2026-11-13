import { apiFetch } from "@/lib/api";
import { corpoInvalido, exigirPerfil, lerJson, problema, repassar } from "@/server/http";

const ENDPOINT_BACK = "/usuarios";

export async function POST(request: Request) {
    const negado = await exigirPerfil(["ADMIN"], "Somente administradores podem cadastrar usuários.");
    if (negado) return negado;

    const dados = await lerJson<Record<string, string>>(request);
    if (!dados) return corpoInvalido();

    const res = await apiFetch(`${ENDPOINT_BACK}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            registration: dados.registration,
            name: dados.name,
            email: dados.email,
            role: dados.role,
            passwordHash: dados.password,
        }),
    });

    return repassar(res);
}

export async function DELETE(request: Request) {
    const negado = await exigirPerfil(["ADMIN"], "Somente administradores podem remover usuários.");
    if (negado) return negado;

    const email = new URL(request.url).searchParams.get("email");
    if (!email) return problema(400, "Requisição inválida", "Informe o e-mail do usuário a ser removido.");

    const res = await apiFetch(`${ENDPOINT_BACK}/${encodeURIComponent(email)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    return repassar(res);
}
