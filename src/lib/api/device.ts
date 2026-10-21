export type DeviceType = "NOTEBOOK" | "HEADPHONE" | "TABLET";

export interface CreateDeviceDTO {
    deviceCategory: DeviceType;
    serialNumbers: string[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function createDevice(
    data: CreateDeviceDTO,
    token: string
): Promise<void> {
    if (!API_URL) {
        throw new Error("A URL da API não está configurada.");
    }

    if (!token.trim()) {
        throw new Error(
            "Você precisa estar autenticado para cadastrar dispositivos."
        );
    }

    const response = await fetch(
        `${API_URL.replace(/\/+$/, "")}/api/v1/devices`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token.trim().replace(/^Bearer\s+/i, "")}`,
            },
            body: JSON.stringify(data),
        }
    );

    if (!response.ok) {
        const message = await response.text();

        throw new Error(
            `Erro HTTP ${response.status}: ${
                message || "Não foi possível cadastrar os dispositivos."
            }`
        );
    }
}