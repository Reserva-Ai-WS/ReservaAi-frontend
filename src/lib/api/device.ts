import { lerProblema, mensagemDe } from "@/lib/problem";

export type DeviceType = "NOTEBOOK" | "HEADPHONE" | "TABLET";

export interface RequestDeviceDTO {
    deviceCategory: DeviceType;
    serialNumbers: string[];
}

const ROTA = "/api/dispositivos";

export async function createDevices(data: RequestDeviceDTO): Promise<void> {
    const res = await fetch(ROTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        throw new Error(
            mensagemDe(await lerProblema(res), "Não foi possível cadastrar os dispositivos.")
        );
    }
}

export async function updateDevicesAvailability(
    deviceCategory: DeviceType,
    serialNumbers: string[],
    availabe: boolean
): Promise<void> {

    const res = await fetch(ROTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({deviceCategory, serialNumbers, availabe}),
    });

    if (!res.ok) return;

    if (res.status === 404) {
        throw new Error("Um ou mais códigos não foram encontrados nessa categoria");
    }

    throw new Error(mensagemDe(await lerProblema(res),"Erro ao alterar dispositivos."))
}

export async function removeDevices(
    deviceCategory: DeviceType,
    serialNumbers: string[]
): Promise<void> {
    const res = await fetch(ROTA, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceCategory, serialNumbers }),
    });

    if (res.ok) return;

    if (res.status === 404) {
        throw new Error("Um ou mais códigos não foram encontrados nessa categoria.");
    }

    throw new Error(mensagemDe(await lerProblema(res), "Erro ao remover dispositivos."));
}
