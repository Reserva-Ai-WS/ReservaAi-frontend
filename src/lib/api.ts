import { cookies } from "next/headers";
import { origemDoNavegador } from "@/server/origem";

export async function apiFetch(path: string, init: RequestInit = {}) {
    const token = (await cookies()).get("token")?.value;

    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json, application/problem+json");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const origem = await origemDoNavegador();
    if (origem) headers.set("X-App-Origin", origem);

    return fetch(`${process.env.API_URL}${path}`, { ...init, headers, cache: "no-store" });
}