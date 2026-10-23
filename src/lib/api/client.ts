import { ApiErrorResponse } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

export async function apiClient<T> (
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token =
        typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

    const headers: HeadersInit = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const errorData: ApiErrorResponse | null = await response
            .json()
            .catch(() => null);

        throw new Error(
            errorData?.detail ||
            errorData?.message ||
            "Ocorreu um erro na comunicação com o servidor."
        );
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json() as Promise<T>;
}