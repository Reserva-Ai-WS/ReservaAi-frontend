import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const TAMANHOS_CAMPO = {
    compacto: "h-11 rounded-lg px-4",
    medio: "h-12 rounded-xl px-4",
    grande: "h-[55px] rounded-[13px] px-[25px]",
} as const;

export type TamanhoCampo = keyof typeof TAMANHOS_CAMPO;

export const classeCampo = (erro?: string, tamanho: TamanhoCampo = "medio") =>
    cn(
        "w-full border text-base text-[#151520] placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60",
        TAMANHOS_CAMPO[tamanho],
        erro
            ? "border-red-600 bg-red-50 focus:ring-red-300"
            : "border-[#2a2275] bg-[#f6f5fc] focus:ring-[#0b3a78]/40"
    );

export function Campo({ id, rotulo, erro, dica, className, children }: {
    id: string; rotulo: string; erro?: string; dica?: string; className?: string; children: ReactNode;
}) {
    return (
        <div className={cn("space-y-2", className)}>
            <label htmlFor={id} className="block text-base font-semibold text-[#151520]">{rotulo}</label>
            {children}
            {erro ? (
                <p id={`${id}-erro`} role="alert" className="text-sm text-red-600">{erro}</p>
            ) : (
                dica && <p className="text-sm text-[#151520]">{dica}</p>
            )}
        </div>
    );
}
