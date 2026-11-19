import { apiFetch } from "@/lib/api";
import { CAMINHO_ACAO, ROLES_APROVADORES } from "@/features/aprovacoes/utils";
import { SEGMENTO_API } from "@/features/reservas/utils";
import { exigirPerfil, lerJson, problema, repassarOuVazio } from "@/server/http";

const SEGMENTOS = new Set(Object.values(SEGMENTO_API));
const ACOES = new Set(Object.values(CAMINHO_ACAO));

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ tipo: string; id: string; acao: string }> },
) {
    const negado = await exigirPerfil(ROLES_APROVADORES, "Você não tem permissão para esta ação.");
    if (negado) return negado;

    const { tipo, id, acao } = await params;
    if (!SEGMENTOS.has(tipo) || !ACOES.has(acao)) {
        return problema(400, "Requisição inválida", "Tipo de reserva ou ação inválidos.");
    }

    if (acao === CAMINHO_ACAO.CANCELAR) {
        if (tipo !== SEGMENTO_API.SALA) {
            return problema(501, "Não disponível", "O cancelamento de reservas de dispositivos ainda não está disponível.");
        }
        return repassarOuVazio(await apiFetch(`/reserves/rooms/${encodeURIComponent(id)}/approved`, { method: "PATCH" }));
    }

    const corpo = (await lerJson<unknown>(request)) ?? {};

    const res = await apiFetch(`/reservas/${tipo}/${encodeURIComponent(id)}/${acao}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
    });

    return repassarOuVazio(res);
}
