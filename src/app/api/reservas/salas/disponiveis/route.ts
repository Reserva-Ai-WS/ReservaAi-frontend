import { apiFetch } from "@/lib/api";
import { repassar } from "@/server/http";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const consulta = new URLSearchParams({
        startAt: searchParams.get("startAt") ?? "",
        endAt: searchParams.get("endAt") ?? "",
    });

    return repassar(await apiFetch(`/reserves/rooms/available?${consulta}`));
}
