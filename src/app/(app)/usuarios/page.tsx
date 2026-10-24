import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { UsuariosLista } from "@/features/usuarios/UsuariosLista";
import type { Usuario } from "@/features/usuarios/types";

export default async function UsuariosPage() {

    if ((await cookies()).get("role")?.value !== "ADMIN") redirect("/");

    let usuarios: Usuario[] = [];
    let erro: string | null = null;

    try {
        const res = await apiFetch("/usuarios"); // GET /api/v1/usuarios
        if (res.ok) usuarios = await res.json();
        else erro = mensagemDe(await lerProblema(res), "Não foi possível carregar os usuários.");
    } catch {
        erro = "Não foi possível conectar ao servidor. Tente novamente em instantes.";
    }

    return <UsuariosLista usuarios={usuarios} erro={erro} />;
}
