"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

function paginasVisiveis(atual: number, total: number): (number | "…")[] {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);

    const nums = [...new Set([1, total, atual - 1, atual, atual + 1])]
        .filter((p) => p >= 1 && p <= total)
        .sort((a, b) => a - b);

    const saida: (number | "…")[] = [];
    nums.forEach((p, i) => {
        if (i > 0 && p - nums[i - 1] > 1) saida.push("…");
        saida.push(p);
    });
    return saida;
}

type Props = {
    pagina: number;
    porPagina: number;
    total: number;
    onChange: (pagina: number) => void;
    unidade?: [singular: string, plural: string];
};

export function Paginacao({ pagina, porPagina, total, onChange, unidade = ["item", "itens"] }: Props) {
    if (total === 0) return null;

    const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
    const primeiro = (pagina - 1) * porPagina + 1;
    const ultimo = Math.min(pagina * porPagina, total);

    const base = "grid h-9 min-w-9 cursor-pointer place-items-center rounded-lg border px-2 text-sm transition-colors";

    return (
        <nav aria-label="Paginação" className="flex shrink-0 flex-wrap items-center justify-between gap-3 pt-4">
            <p className="text-sm text-[#151520]">
                Mostrando {primeiro}–{ultimo} de {total} {total === 1 ? unidade[0] : unidade[1]}
            </p>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    aria-label="Página anterior"
                    disabled={pagina === 1}
                    onClick={() => onChange(pagina - 1)}
                    className={`${base} border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40`}
                >
                    <ChevronLeft className="size-4" />
                </button>

                {paginasVisiveis(pagina, totalPaginas).map((p, i) =>
                    p === "…" ? (
                        <span key={`gap-${i}`} className="px-1 text-slate-500">…</span>
                    ) : (
                        <button
                            key={p}
                            type="button"
                            aria-current={p === pagina ? "page" : undefined}
                            onClick={() => onChange(p)}
                            className={`${base} ${
                                p === pagina
                                    ? "border-[#0b3a78] bg-[#0b3a78] font-semibold text-white"
                                    : "border-slate-300 bg-white text-[#0b3a78] hover:bg-slate-50"
                            }`}
                        >
                            {p}
                        </button>
                    ),
                )}

                <button
                    type="button"
                    aria-label="Próxima página"
                    disabled={pagina === totalPaginas}
                    onClick={() => onChange(pagina + 1)}
                    className={`${base} border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40`}
                >
                    <ChevronRight className="size-4" />
                </button>
            </div>
        </nav>
    );
}