import { apiFetch } from "@/lib/api";
import { MinhasReservas } from "@/features/reservas/MinhasReservas";
import type { Reserva } from "@/features/reservas/types";
import { lerProblema, mensagemDe } from "@/features/reservas/utils";

export default async function MinhasReservasPage() {
    let reservas: Reserva[] = [];
    let erro: string | null = null;

    try {
        const res = await apiFetch("/reservas/minhas"); // GET /api/v1/reservas/minhas
        if (res.ok) reservas = await res.json();
        else erro = mensagemDe(await lerProblema(res), "Não foi possível carregar suas reservas.");
    } catch {
        erro = "Não foi possível conectar ao servidor. Tente novamente em instantes.";
    }

    return <MinhasReservas reservas={reservas} erro={erro} />;
}
