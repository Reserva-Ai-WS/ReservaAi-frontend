export interface ProblemDetails {
    type?: string;
    title?: string;
    status?: number;
    detail?: string;
    message?: string;
    errors?: { field: string; message: string }[];
}

export async function lerProblema(res: Response): Promise<ProblemDetails> {
    try {
        return (await res.json()) as ProblemDetails;
    } catch {
        return {};
    }
}

export const mensagemDe = (p: ProblemDetails, padrao: string) => p.detail ?? p.title ?? p.message ?? padrao;

export const ERRO_CONEXAO = "Não foi possível conectar ao servidor. Tente novamente em instantes.";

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

export async function exigirOk(res: Response, padrao: string | ((status: number) => string)): Promise<void> {
    if (res.ok) return;
    const problema = await lerProblema(res);
    const mensagemPadrao = typeof padrao === "function" ? padrao(res.status) : padrao;
    throw new ApiError(mensagemDe(problema, mensagemPadrao), res.status, problema);
}
