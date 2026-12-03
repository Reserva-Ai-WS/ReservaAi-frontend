import { apiFetch } from "@/lib/api";
import { corpoInvalido, lerJson, repassar } from "@/server/http";

type Corpo = { stage?: unknown; decision?: unknown; rejectionReason?: unknown };

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const dados = await lerJson<Corpo>(request);
    if (!dados) return corpoInvalido();

    const rejectionReason =
        typeof dados.rejectionReason === "string" ? dados.rejectionReason.trim() || undefined : undefined;

    const res = await apiFetch(`/reserves/room/${encodeURIComponent(id)}/approval`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            stage: dados.stage,
            decision: dados.decision,
            rejectionReason,
        }),
    });

    return repassar(res);
}
