import { lerProblema, mensagemDe } from "@/lib/problem";

export interface CreateRoomPayload {
    capacity: number;
    location: string;
}

export interface RoomResponse {
    id: string;
    capacity: number;
    location: string;
}

// As chamadas passam pelos routes do Next (app/api/salas),
// que leem o token do cookie e enviam ao back como "Authorization: Bearer".
async function verificar(res: Response, padrao: string) {
    if (!res.ok) throw new Error(mensagemDe(await lerProblema(res), padrao));
}

export const roomsApi = {
    list: async (): Promise<RoomResponse[]> => {
        const res = await fetch("/api/salas", { cache: "no-store" });
        await verificar(res, "Não foi possível carregar as salas.");
        return res.json();
    },

    create: async (payload: CreateRoomPayload): Promise<RoomResponse> => {
        const res = await fetch("/api/salas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        await verificar(res, "Não foi possível cadastrar a sala.");
        return res.json();
    },

    remove: async (id: string): Promise<void> => {
        const res = await fetch(`/api/salas/${encodeURIComponent(id)}`, { method: "DELETE" });
        await verificar(res, "Não foi possível remover a sala.");
    },
};
