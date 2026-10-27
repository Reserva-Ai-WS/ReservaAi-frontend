import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import type { DeviceType } from "@/lib/api/device";
import { getAllowedDeviceTypes, type DeviceRole } from "@/lib/auth/device.permission";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

async function repassar(request: Request, method: "POST" | "DELETE") {
    const role = (await cookies()).get("role")?.value;
    const permitidos =
        role === "WEG" || role === "MANAGEMENT" ? getAllowedDeviceTypes(role as DeviceRole) : [];

    let dados: { deviceCategory?: DeviceType; serialNumbers?: string[] };
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

    if (!dados.deviceCategory || !permitidos.includes(dados.deviceCategory)) {
        return problema(403, "Acesso negado", "Seu perfil não pode gerenciar esse tipo de dispositivo.");
    }

    const res = await apiFetch("/devices", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            deviceCategory: dados.deviceCategory,
            serialNumbers: dados.serialNumbers ?? [],
        }),
    });

    if (res.status === 204) return new NextResponse(null, { status: 204 });

    return new NextResponse(await res.text(), {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}

export function POST(request: Request) {
    return repassar(request, "POST");
}

export function DELETE(request: Request) {
    return repassar(request, "DELETE");
}
