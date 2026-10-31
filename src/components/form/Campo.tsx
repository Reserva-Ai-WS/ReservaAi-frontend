import type { ReactNode } from "react";

export const classeCampo = (erro?: string) =>
    `h-12 w-full rounded-xl border cursor-pointer px-4 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
        erro
            ? "border-red-600 bg-red-50 focus:ring-red-300"
            : "border-[#2a2275] bg-[#f6f5fc] focus:ring-[#0b3a78]/40"
    }`;

export function Campo({ id, rotulo, erro, dica, children }: {
    id: string; rotulo: string; erro?: string; dica?: string; children: ReactNode;
}) {
    return (
        <div className="space-y-2">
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
