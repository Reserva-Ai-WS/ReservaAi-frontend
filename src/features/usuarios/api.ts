import { exigirOk } from "@/lib/problem";
import type { AtualizarUsuario, NovoUsuario, Usuario } from "./types";

const ROTA = "/api/usuarios";
const JSON_HEADERS = { "Content-Type": "application/json" };

function mensagemPadraoDaRemocao(status: number): string {
    if (status === 400 || status === 409) return "Não foi possível remover este usuário.";
    if (status === 401 || status === 403) return "Você não tem permissão para remover usuários.";
    return "Não foi possível concluir a remoção. Tente novamente.";
}

export async function cadastrarUsuario(valores: NovoUsuario): Promise<void> {
    const res = await fetch(ROTA, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
            ...valores,
            name: valores.name.trim(),
            registration: valores.registration.trim(),
            email: valores.email.trim(),
        }),
    });
    await exigirOk(res, "Não foi possível cadastrar o usuário.");
}

export async function atualizarUsuario(id: Usuario["id"], valores: AtualizarUsuario): Promise<void> {
    const res = await fetch(`${ROTA}/${id}`, {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify({
            name: valores.name.trim(),
            registration: valores.registration.trim(),
            email: valores.email.trim(),
            role: valores.role,
            ativo: valores.ativo,
        }),
    });
    await exigirOk(res, "Não foi possível atualizar o usuário.");
}

export async function removeUser(email: Usuario["email"]): Promise<void> {
    const res = await fetch(`${ROTA}?email=${encodeURIComponent(email)}`, { method: "DELETE" });
    await exigirOk(res, mensagemPadraoDaRemocao);
}
