export interface CreateRoomPayload {
    capacity: number;
    location: string;
}

export interface RoomResponse {
    id: string;
    capacity: number;
    location: string;
}
