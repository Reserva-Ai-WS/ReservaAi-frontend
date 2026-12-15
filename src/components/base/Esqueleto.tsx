import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EsqueletoProps = {
    className?: string;
    escuro?: boolean;
};

export function Esqueleto({ className, escuro = false }: EsqueletoProps) {
    return (
        <div
            data-testid="skeleton"
            aria-hidden="true"
            className={cn("rounded-md", escuro ? "esqueleto-escuro" : "esqueleto", className)}
        />
    );
}

export function Carregando({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div role="status" aria-live="polite" aria-busy="true" className={cn("entrada-esqueleto", className)}>
            <span className="sr-only">Carregando a página...</span>
            {children}
        </div>
    );
}

export function EsqueletoCabecalho({ comAcoes = false }: { comAcoes?: boolean }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="w-full max-w-xl space-y-3">
                <Esqueleto className="h-9 w-64 max-w-full" />
                <Esqueleto className="h-4 w-full" />
                <Esqueleto className="h-4 w-3/4" />
            </div>
            {comAcoes && <Esqueleto className="h-[42px] w-56 rounded-full" />}
        </div>
    );
}

export function EsqueletoLinhas({ quantidade = 6 }: { quantidade?: number }) {
    return (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F6F6F8] p-4">
            {Array.from({ length: quantidade }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
                    <Esqueleto className="size-12 shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-2">
                        <Esqueleto className="h-4 w-1/3" />
                        <Esqueleto className="h-3 w-1/2" />
                    </div>
                    <Esqueleto className="hidden h-9 w-36 rounded-xl md:block" />
                </div>
            ))}
        </div>
    );
}
