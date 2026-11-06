import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { AprovacaoReservas } from "@/features/aprovacoes/AprovacaoReservas";
import type { ReservaAprovacao } from "@/features/aprovacoes/types";
import { buscarAprovadas, buscarPendentes } from "@/features/aprovacoes/api";
import { ROLES_APROVADORES } from "@/features/aprovacoes/utils";

async function carregar(path: string, padrao: string) {
    try {
        const res = await apiFetch(path);
        if (res.ok) return { dados: (await res.json()) as ReservaAprovacao[], erro: null };
        return { dados: [] as ReservaAprovacao[], erro: mensagemDe(await lerProblema(res), padrao) };
    } catch {
        return { dados: [] as ReservaAprovacao[], erro: "Não foi possível conectar ao servidor. Tente novamente em instantes." };
    }
}

export default async function AprovacoesPage() {

    const role = (await cookies()).get("role")?.value ?? "";
    if (!ROLES_APROVADORES.includes(role)) redirect("/");

    const ehWeg = role === "WEG";

    const [pendentes, aprovadas] = await Promise.all([
        buscarPendentes(),
        ehWeg ? buscarAprovadas() : Promise.resolve({ dados: [], erro: null }),
    ]);

    return (
        <AprovacaoReservas
            role={role}
            pendentes={pendentes.dados} erroPendentes={pendentes.erro}
            aprovadas={aprovadas.dados} erroAprovadas={aprovadas.erro}
        />
    );
}