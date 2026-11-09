import { ApiError, exigirOk, lerProblema, mensagemDe } from "@/lib/problem";
import type { NovaReservaForm } from "./novaReserva";
import type { NovaReservaDispositivoForm } from "./novaReservaDispositivo";
import type { Reserva } from "./types";
import { SEGMENTO_API } from "./utils";

const JSON_HEADERS = { "Content-Type": "application/json" };
const MENSAGEM_SOLICITAR = "Não foi possível solicitar a reserva.";

const MENSAGEM_CANCELAR_POR_STATUS: Record<number, string> = {
    401: "Sua sessão expirou. Entre novamente para continuar.",
    403: "Você só pode cancelar reservas criadas por você.",
    404: "Esta reserva não existe mais.",
    409: "Esta reserva não pode mais ser cancelada.",
    422: "Esta reserva não pode mais ser cancelada.",
};

export async function solicitarReservaSala(dados: NovaReservaForm): Promise<void> {
    const res = await fetch("/api/reservas/salas", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ ...dados, justificativa: dados.justificativa.trim() }),
    });
    await exigirOk(res, MENSAGEM_SOLICITAR);
}

export async function solicitarReservaDispositivo(dados: NovaReservaDispositivoForm): Promise<void> {
    const res = await fetch("/api/reservas/dispositivos", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ ...dados, quantidade: Number(dados.quantidade), justificativa: dados.justificativa.trim() }),
    });
    await exigirOk(res, MENSAGEM_SOLICITAR);
}

export async function cancelarReserva({ id, tipo }: Pick<Reserva, "id" | "tipo">): Promise<void> {
    const res = await fetch(`/api/reservas/${SEGMENTO_API[tipo]}/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
    if (res.ok) return;

    const problema = await lerProblema(res);
    const mensagem =
        problema.detail ??
        MENSAGEM_CANCELAR_POR_STATUS[res.status] ??
        mensagemDe(problema, "Não foi possível cancelar a reserva.");
    throw new ApiError(mensagem, res.status, problema);
}
