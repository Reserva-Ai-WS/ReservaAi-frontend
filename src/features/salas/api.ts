import { exigirOk } from "@/lib/problem";
import type { CreateRoomPayload, RoomResponse } from "./types";

const ROTA = "/api/salas";
const JSON_HEADERS = { "Content-Type": "application/json" };

const rotaDaSala = (id: RoomResponse["id"]) => `${ROTA}/${encodeURIComponent(id)}`;

export async function listarSalas(): Promise<RoomResponse[]> {
    const res = await fetch(ROTA, { cache: "no-store" });
    await exigirOk(res, "Não foi possível carregar as salas.");
    return res.json();
}

export async function cadastrarSala(payload: CreateRoomPayload): Promise<RoomResponse> {
    const res = await fetch(ROTA, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
    });
    await exigirOk(res, "Não foi possível cadastrar a sala.");
    return res.json();
}

export async function alterarDisponibilidadeSala(id: RoomResponse["id"], disponivel: boolean): Promise<void> {
    const res = await fetch(rotaDaSala(id), {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify({ disponivel }),
    });
    await exigirOk(res, "Não foi possível alterar a sala.");
}

export async function removerSala(id: RoomResponse["id"]): Promise<void> {
    const res = await fetch(rotaDaSala(id), { method: "DELETE" });
    await exigirOk(res, "Não foi possível remover a sala.");
}
