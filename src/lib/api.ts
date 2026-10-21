import { cookies } from "next/headers";

export async function apiFetch(path: string, init: RequestInit = {}) {
    const token = (await cookies()).get("token")?.value;

    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json, application/problem+json");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    return fetch(`${process.env.API_URL}${path}`, { ...init, headers, cache: "no-store" });
}