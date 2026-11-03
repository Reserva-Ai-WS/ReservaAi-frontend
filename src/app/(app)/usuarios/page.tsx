import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { UsuariosLista } from "@/features/usuarios/UsuariosLista";
import type { Role, Usuario } from "@/features/usuarios/types";

function readSession(token: string | undefined) : { email: string, role: string } | null {
    if (!token) return null;

    try {
        const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf-8"));
        return { email: String(payload.sub), role: String(payload.role) };
    } catch {
        return null;
    }
}

export default async function UsuariosPage() {
    const role = (await cookies()).get("role")?.value;

    if (role !== "ADMIN") redirect("/");

    const token = (await cookies()).get("token")?.value;
    const session = readSession(token)

    let usuarios: Usuario[] = [];
    let erro: string | null = null;

    try {
        const res = await apiFetch(`/usuarios`); // GET /api/v1/usuarios
        if (!res.ok) throw new Error("Não foi possível carregar os usuários.");

        usuarios = await res.json();
    } catch {
        erro = "Não foi possível conectar ao servidor. Tente novamente em instantes.";
    }

    return <UsuariosLista
        usuarios={usuarios}
        erro={erro}
        logado={{email: session?.email ?? "", role: role ?? ("" as Role)}}
    />;
}
