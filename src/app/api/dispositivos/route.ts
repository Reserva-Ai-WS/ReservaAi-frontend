import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import type { DeviceType } from "@/features/dispositivos/types";
import { getAllowedDeviceTypes, type DeviceRole } from "@/lib/auth/device.permission";
import { corpoInvalido, lerJson, problema, repassar } from "@/server/http";

type Corpo = { deviceCategory?: DeviceType; serialNumbers?: string[]; available?: boolean };

type DispositivoDoBack = {
    deviceCategory?: string;
    deviceCategories?: string;
    category?: string;
};

function categoriaDe(dispositivo: DispositivoDoBack) {
    return String(
        dispositivo.deviceCategory ?? dispositivo.deviceCategories ?? dispositivo.category ?? ""
    ).toUpperCase() as DeviceType;
}

export async function GET() {
    const role = (await cookies()).get("role")?.value;
    const permitidos =
        role === "WEG" || role === "MANAGEMENT" ? getAllowedDeviceTypes(role as DeviceRole) : [];

    if (permitidos.length === 0) {
        return problema(403, "Acesso negado", "Seu perfil não pode gerenciar dispositivos.");
    }

    const res = await apiFetch("/devices");
    if (!res.ok) return repassar(res);

    const json = (await res.json()) as unknown;
    const lista = Array.isArray(json) ? json : ((json as { content?: unknown })?.content ?? []);

    const dispositivos = (Array.isArray(lista) ? lista : []).filter(
        (item): item is DispositivoDoBack =>
            typeof item === "object" &&
            item !== null &&
            permitidos.includes(categoriaDe(item as DispositivoDoBack))
    );

    return NextResponse.json(dispositivos);
}

async function encaminhar(request: Request, method: "POST" | "DELETE" | "PATCH") {
    const role = (await cookies()).get("role")?.value;
    const permitidos =
        role === "WEG" || role === "MANAGEMENT" ? getAllowedDeviceTypes(role as DeviceRole) : [];

    const dados = await lerJson<Corpo>(request);
    if (!dados) return corpoInvalido();

    if (!dados.deviceCategory || !permitidos.includes(dados.deviceCategory)) {
        return problema(403, "Acesso negado", "Seu perfil não pode gerenciar esse tipo de dispositivo.");
    }

    if (method === "PATCH" && typeof dados.available !== "boolean") {
        return problema(400, "Requisição Inválida", "Informe se o dispositivo está disponível ou indisponível.");
    }

    const res = await apiFetch("/devices", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            deviceCategory: dados.deviceCategory,
            serialNumbers: dados.serialNumbers ?? [],
            available: dados.available,
        }),
    });

    return repassar(res);
}

export const POST = (request: Request) => encaminhar(request, "POST");
export const PATCH = (request: Request) => encaminhar(request, "PATCH");
export const DELETE = (request: Request) => encaminhar(request, "DELETE");
