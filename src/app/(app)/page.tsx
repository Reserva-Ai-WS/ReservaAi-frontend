import { cookies } from "next/headers";
import { Calendario } from "@/features/calendario/Calendario";
import { PainelReserva } from "@/features/calendario/PainelReserva";
import { podeGerenciarCatalogo, podeGerenciarTablets } from "@/lib/auth/permissions";
import { apiFetch } from "@/lib/api";
import type { SalaOpcao } from "@/features/reservas/novaReserva";

// busca as salas cadastradas no back; se falhar, o painel mostra a lista vazia
async function buscarSalas(): Promise<SalaOpcao[]> {
    try {
        const res = await apiFetch("/rooms");
        if (!res.ok) return [];

        const lista = (await res.json()) as { id: string; location: string }[];
        return lista.map((sala) => ({ id: sala.id, nome: sala.location }));
    } catch {
        return [];
    }
}

const dispositivos = [
    { id: 1, nome: "Tablet" },
    { id: 2, nome: "Notebook" },
    { id: 3, nome: "Fone de Ouvido" },
];

export default async function CalendarioPage() {
    const role = (await cookies()).get("role")?.value ?? "";
    const catalogo = podeGerenciarCatalogo(role);
    const salas = await buscarSalas();

    return (
        <div className="grid gap-6 lg:h-full lg:grid-cols-[1fr_500px]">
            <Calendario reservas={[""]} />

            <aside className="flex flex-col gap-6 lg:min-h-0">
                <PainelReserva
                    titulo="Reserva - Sala"
                    tipo="sala"
                    itens={salas}
                    gerenciarCatalogo={catalogo}
                    role={role}
                    className="lg:max-h-[calc(50%-12px)] lg:min-h-0"
                />
                <PainelReserva
                    titulo="Reserva - Dispositivo"
                    tipo="dispositivo"
                    itens={dispositivos}
                    gerenciarCatalogo={catalogo}
                    gerenciarTablets={podeGerenciarTablets(role)}
                    role={role}
                    className="lg:min-h-0 lg:flex-1"
                />
            </aside>
        </div>
    );
}