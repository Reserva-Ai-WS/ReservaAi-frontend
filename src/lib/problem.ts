export interface ProblemDetails {
    type?: string;
    title?: string;
    status?: number;
    detail?: string;
    message?: string;
    error?: string;
    errors?: { field: string; message: string }[];
}

const ERRO_DE_VALIDACAO = "Requisição inválida!";
const ERRO_DE_CAMPO = /^([A-Za-z_][\w.[\]]*):\s*(.+)$/;

function errosDeCampo(mensagem: string): { field: string; message: string }[] | null {
    const erros: { field: string; message: string }[] = [];
    for (const parte of mensagem.split(";").map((p) => p.trim()).filter(Boolean)) {
        const encontrado = ERRO_DE_CAMPO.exec(parte);
        if (!encontrado) return null;
        erros.push({ field: encontrado[1], message: encontrado[2].trim() });
    }
    return erros.length ? erros : null;
}

export function normalizarProblema(p: ProblemDetails): ProblemDetails {
    if (p.error !== ERRO_DE_VALIDACAO) return p;
    const errors = p.errors?.length ? p.errors : typeof p.message === "string" ? errosDeCampo(p.message) : null;
    if (!errors) return p;
    return { ...p, errors, detail: p.detail ?? errors.map((e) => e.message).join(" ") };
}

export async function lerProblema(res: Response): Promise<ProblemDetails> {
    try {
        const corpo = (await res.json()) as unknown;
        if (!corpo || typeof corpo !== "object") return {};
        return normalizarProblema(corpo as ProblemDetails);
    } catch {
        return {};
    }
}

export const mensagemDe = (p: ProblemDetails, padrao: string) => p.detail ?? p.title ?? p.message ?? padrao;

export const ERRO_CONEXAO = "Não foi possível conectar ao servidor. Tente novamente em instantes.";

const MENSAGENS_POR_STATUS: Record<number, string> = {
    400: "Os dados enviados são inválidos. Confira os campos e tente novamente.",
    401: "Sua sessão expirou. Faça login novamente.",
    403: "Você não tem permissão para realizar esta ação.",
    404: "O item procurado não foi encontrado.",
    409: "Esta ação entra em conflito com outro registro. Atualize a página e tente de novo.",
    422: "Não foi possível concluir a ação. Confira as regras e tente novamente.",
    429: "Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.",
};

export const ERRO_SERVIDOR = "O servidor está com problemas no momento. Tente novamente em instantes.";
export const ERRO_INESPERADO = "Não foi possível concluir a operação. Tente novamente.";

export function mensagemPorStatus(status: number): string {
    if (MENSAGENS_POR_STATUS[status]) return MENSAGENS_POR_STATUS[status];
    if (status >= 500) return ERRO_SERVIDOR;
    return ERRO_INESPERADO;
}

export class ApiError extends Error {
    status: number;
    problema: ProblemDetails;

    constructor(message: string, status: number, problema: ProblemDetails) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.problema = problema;
    }
}

export async function exigirOk(
    res: Response,
    padrao: string | ((status: number) => string) = mensagemPorStatus,
): Promise<void> {
    if (res.ok) return;
    const problema = await lerProblema(res);
    const mensagemPadrao = typeof padrao === "function" ? padrao(res.status) : padrao;
    throw new ApiError(mensagemDe(problema, mensagemPadrao), res.status, problema);
}
