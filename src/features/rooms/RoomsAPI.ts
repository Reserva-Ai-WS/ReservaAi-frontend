import { apiClient } from "@/lib/api/client";

export interface CreateRoomPayload {
    nome: string;
}

export interface RoomResponse {
    id: number;
    nome: string;
}

export const roomsApi = {
    create: async (payload: CreateRoomPayload): Promise<RoomResponse> => {
        return apiClient<RoomResponse>("/api/v1/salas", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },
};