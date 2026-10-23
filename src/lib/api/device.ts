export type DeviceType = "NOTEBOOK" | "HEADPHONE" | "TABLET";

export interface RequestDeviceDTO {
    deviceCategory: DeviceType;
    serialNumbers: string[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function createDevices(
    data: RequestDeviceDTO,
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

export async function removeDevices(
    token: string,
    deviceCategory: DeviceType,
    serialNumbers: string[]
): Promise<void> {
    const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/devices`,
        {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                deviceCategory,
                serialNumbers,
            }),
        }
    );

    if (response.status === 204) {
        return;
    }

    if (response.status === 404) {
        throw new Error(
            "Um ou mais códigos não foram encontrados nessa categoria."
        );
    }

    if (response.status === 401 || response.status === 403) {
        throw new Error(
            "Você não tem permissão para remover esses dispositivos."
        );
    }

    throw new Error("Erro ao remover dispositivos.");
}