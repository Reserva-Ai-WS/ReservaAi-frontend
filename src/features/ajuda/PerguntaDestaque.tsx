"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CorBadge, Pergunta } from "./dados";

const ESTILO_BADGE: Record<CorBadge, { pill: string; dot: string }> = {
    cinza: {
        pill: "bg-[#EAF0FA] text-[#0E306E]",
        dot: "bg-[#64748B]",
    },
    azul: {
        pill: "bg-[#EAF0FA] text-[#0E306E]",
        dot: "bg-[#0B4FB3]",
    },
    branco: {
        pill: "bg-[#062B6E] text-white",
        dot: "bg-white",
    },
};

interface PerguntaDestaqueProps {
    pergunta: Pergunta;
    numero: number;
}

export function PerguntaDestaque({ pergunta, numero }: PerguntaDestaqueProps) {
    const [aberta, setAberta] = useState(false);

    const numeroFormatado = String(numero).padStart(2, "0");

    return (
        <div
            className={cn(
                "rounded-xl border transition-all",
                aberta
                    ? "border-[#e5e7eb] bg-white shadow-sm"
                    : "border-transparent bg-[#F6F6FC] hover:border-[#e5e7eb] hover:bg-[#eef0fa]"
            )}
        >
            <button
                onClick={() => setAberta(!aberta)}
                className="flex w-full cursor-pointer items-start gap-4 px-5 py-5 text-left sm:gap-5 sm:px-6"
            >
                <span className="text-4xl leading-none font-bold text-[#0B4FB3] md:text-5xl">
                    {numeroFormatado}
                </span>
                <div className="flex flex-1 flex-col gap-1 pt-1">
                    <span className="text-[10px] font-semibold tracking-wider text-[#9ca3af] uppercase">
                        {pergunta.categoriaLabel}
                    </span>
                    <span className="text-base font-semibold text-[#0b1a5c] sm:text-lg">
                        {pergunta.titulo}
                    </span>
                </div>
                <div
                    className={cn(
                        "mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors",
                        aberta ? "bg-[#0b1a5c] text-white" : "text-[#9ca3af]"
                    )}
                >
                    <ChevronDown
                        size={20}
                        className={cn("transition-transform", aberta && "rotate-180")}
                    />
                </div>
            </button>

            {aberta && (
                <div className="flex flex-col gap-4 px-5 pb-5 sm:ml-16 sm:px-6 md:ml-20">
                    <p className="text-sm leading-relaxed text-[#6b7280]">{pergunta.resposta}</p>
                    {pergunta.badges && pergunta.badges.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            {pergunta.badges.map((badge, i) => {
                                const estilo = ESTILO_BADGE[badge.cor];
                                return (
                                    <Fragment key={badge.label}>
                                        {i > 0 && (
                                            <span
                                                aria-hidden="true"
                                                className="hidden h-px w-6 bg-[#CBD5E1] sm:block"
                                            />
                                        )}
                                        <span
                                            className={cn(
                                                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold",
                                                estilo.pill
                                            )}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", estilo.dot)}
                                            />
                                            {badge.label}
                                        </span>
                                    </Fragment>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
