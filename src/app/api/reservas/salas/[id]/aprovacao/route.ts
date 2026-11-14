import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";

const problema = (status: number, title: string, detail: string) =>
    NextResponse.json({ title, status, detail }, { status });

// PATCH /api/reservas/salas/{id}/aprovacao  ->  PATCH /reserves/room/{id}/approval (backend)
// Body from the modals: { stage, decision, rejectionReason? / reason? }. Used to approve and to refuse.
// "rejectionReason" (ReservationDecisionRequest) is sent to the backend.
// Who may decide is enforced by the backend.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    let dados: Record<string, unknown>;
    try {
        dados = await request.json();
    } catch {
        return problema(400, "Requisição inválida", "O corpo da requisição não é um JSON válido.");
    }

    const rawReason = dados.rejectionReason ?? dados.reason;
    const rejectionReason =
        typeof rawReason === "string" ? rawReason.trim() || undefined : undefined;

    // @NotNull and enum validation (stage, decision) are done by the backend, which answers in RFC 7807
    const res = await apiFetch(`/reserves/room/${encodeURIComponent(id)}/approval`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            stage: dados.stage,
            decision: dados.decision,
            rejectionReason,
        }),
    });

    // 204 must not have a body
    const body = res.status === 204 ? null : await res.text();

    return new NextResponse(body, {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
}
