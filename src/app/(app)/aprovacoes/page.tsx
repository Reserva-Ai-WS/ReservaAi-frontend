import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AprovacaoReservas } from "@/features/aprovacoes/AprovacaoReservas";
import { buscarAprovadas, buscarPendentes } from "@/features/aprovacoes/api";
import { ROLES_APROVADORES } from "@/features/aprovacoes/utils";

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