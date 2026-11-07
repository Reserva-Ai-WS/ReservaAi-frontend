import { ApiError, ERRO_CONEXAO, exigirOk } from "@/lib/problem";
import type { DeviceType, RequestDeviceDTO } from "./types";

const ROTA = "/api/dispositivos";
const JSON_HEADERS = { "Content-Type": "application/json" };
const CODIGOS_NAO_ENCONTRADOS = "Um ou mais códigos não foram encontrados nessa categoria.";

async function enviar(method: "POST" | "PATCH" | "DELETE", corpo: unknown, padrao: string): Promise<void> {
    let res: Response;
    try {
        res = await fetch(ROTA, { method, headers: JSON_HEADERS, body: JSON.stringify(corpo) });
    } catch {
        throw new ApiError(ERRO_CONEXAO, 0, {});
    }

    if (res.status === 404 && method !== "POST") {
        throw new ApiError(CODIGOS_NAO_ENCONTRADOS, 404, { status: 404 });
    }
    await exigirOk(res, padrao);
}

export function createDevices(data: RequestDeviceDTO): Promise<void> {
    return enviar("POST", data, "Não foi possível cadastrar os dispositivos.");
}

export function updateDevicesAvailability(
    deviceCategory: DeviceType,
    serialNumbers: string[],
    available: boolean,
): Promise<void> {
    return enviar("PATCH", { deviceCategory, serialNumbers, available }, "Erro ao alterar dispositivos.");
}

export function removeDevices(deviceCategory: DeviceType, serialNumbers: string[]): Promise<void> {
    return enviar("DELETE", { deviceCategory, serialNumbers }, "Erro ao remover dispositivos.");
}
