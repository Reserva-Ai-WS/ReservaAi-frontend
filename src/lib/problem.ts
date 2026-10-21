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