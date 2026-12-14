import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type CabecalhoPaginaProps = {
    titulo: string;
    descricao?: ReactNode;
    acoes?: ReactNode;
    className?: string;
    classeDescricao?: string;
};

export function CabecalhoPagina({ titulo, descricao, acoes, className, classeDescricao }: CabecalhoPaginaProps) {
    return (
        <header className={cn("flex shrink-0 flex-wrap items-end justify-between gap-4", className)}>
            <div className="min-w-0">
                <h1 className="text-3xl font-bold text-[#00004D] sm:text-4xl">{titulo}</h1>
                {descricao && (
                    <p className={cn("mt-1 text-base text-[#151520]", classeDescricao)}>{descricao}</p>
                )}
            </div>

            {acoes && <div className="flex flex-wrap items-center gap-3">{acoes}</div>}
        </header>
    );
}
