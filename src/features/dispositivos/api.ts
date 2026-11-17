import { ApiError, ERRO_CONEXAO, exigirOk } from "@/lib/problem";
import type { Device, DeviceType, RequestDeviceDTO } from "./types";

const ROTA = "/api/dispositivos";
const JSON_HEADERS = { "Content-Type": "application/json" };
const CODIGOS_NAO_ENCONTRADOS = "Um ou mais códigos não foram encontrados nessa categoria.";
const TIPOS_DE_DISPOSITIVO: DeviceType[] = ["NOTEBOOK", "HEADPHONE", "TABLET"];

type Bruto = Record<string, unknown>;

function paraDispositivo(item: Bruto): Device | null {
    const id = item.id;
    const serialNumber = item.serialNumber ?? item.serial_number;
    const categoria = String(item.deviceCategory ?? item.deviceCategories ?? item.category ?? "").toUpperCase();

    if (id == null || typeof serialNumber !== "string" || !serialNumber.trim()) return null;
    if (!TIPOS_DE_DISPOSITIVO.includes(categoria as DeviceType)) return null;

    return {
        id: String(id),
        deviceCategory: categoria as DeviceType,
        serialNumber,
        available: item.available !== false,
    };
}

export async function listDevices(): Promise<Device[]> {
    let res: Response;
    try {
        res = await fetch(ROTA, { headers: { Accept: "application/json" }, cache: "no-store" });
    } catch {
        throw new ApiError(ERRO_CONEXAO, 0, {});
    }

    await exigirOk(res, "Não foi possível carregar os dispositivos.");

    const json = (await res.json()) as unknown;
    const lista = Array.isArray(json) ? json : ((json as { content?: unknown })?.content ?? []);

    if (!Array.isArray(lista)) return [];

    return lista
        .filter((item): item is Bruto => typeof item === "object" && item !== null)
        .map(paraDispositivo)
        .filter((device): device is Device => device !== null);
}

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
