import { cookies } from "next/headers";
import { Calendario } from "@/features/calendario/Calendario";
import { PainelReserva } from "@/features/calendario/PainelReserva";
import { podeGerenciarCatalogo, podeGerenciarTablets } from "@/lib/auth/permissions";
import { apiFetch } from "@/lib/api";
import type { SalaOpcao } from "@/features/reservas/novaReserva";
import type { ReservaDoDia } from "@/features/reservas/ModalReservasDia";
import { paraReserva } from "@/features/reservas/buscarMinhasReservas";
import {AtualizarPeriodicamente} from "@/features/calendario/AtualizarPeriodicamente";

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

// busca as reservas do back e converte para o formato do calendário/modal
async function buscarReservas(salas: SalaOpcao[]): Promise<ReservaDoDia[]> {
    try {
        const res = await apiFetch("/reserves/rooms");
        if (!res.ok) return [];

        const json = (await res.json()) as unknown;
        const lista = (Array.isArray(json) ? json : ((json as { content?: unknown })?.content ?? [])) as Record<string, unknown>[];

        console.log("reservas da API:", Array.isArray(json) ? json.length : json);

        return lista.flatMap((bruto) => {
            const r = paraReserva(bruto);
            if (!r || r.status === "RECUSADA" || r.status === "CANCELADA") return [];

            const sala = salas.find((s) => String(s.id) === String(bruto.roomId));
            return [{
                id: r.id,
                tipo: r.tipo,
                nome: sala?.nome ?? r.nome,
                quantidade: r.quantidade ?? undefined,
                inicio: r.inicio,
                fim: r.fim,
            }];
        });
    } catch {
        return [];
    }
}

export default async function CalendarioPage() {
    const role = (await cookies()).get("role")?.value ?? "";
    const catalogo = podeGerenciarCatalogo(role);
    const salas = await buscarSalas();
    const reservas = await buscarReservas(salas);

    return (
        <div className="grid gap-6 lg:h-full lg:grid-cols-[1fr_500px]">
            <AtualizarPeriodicamente />
            <Calendario reservas={reservas} />

            <aside className="flex flex-col gap-6 lg:min-h-0">
                <PainelReserva
                    titulo="Reserva - Sala"
                    tipo="sala"
                    itens={salas}
                    gerenciarCatalogo={catalogo}
                    role={role}
                    className="lg:max-h-[calc(55%-12px)] lg:min-h-0"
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