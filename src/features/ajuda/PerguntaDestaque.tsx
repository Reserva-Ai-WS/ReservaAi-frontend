"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Pergunta } from "./dados";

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
                    : "border-transparent bg-[#F6F6FC]"
            )}
        >
            <button
                onClick={() => setAberta(!aberta)}
                className="flex w-full cursor-pointer items-start gap-5 px-6 py-5 text-left"
            >
                <span className="text-4xl leading-none font-bold text-[#0B4FB3] md:text-5xl">
                    {numeroFormatado}
                </span>
                <div className="flex flex-1 flex-col gap-1 pt-1">
                    <span className="text-[10px] font-semibold tracking-wider text-[#9ca3af] uppercase">
                        {pergunta.categoriaLabel}
                    </span>
                    <span className="text-lg font-semibold text-[#0b1a5c]">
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
                <div className="px-6 pb-5 ml-16 flex flex-col gap-4 md:ml-20">
                    <p className="text-sm leading-relaxed text-[#6b7280]">{pergunta.resposta}</p>
                    {pergunta.badges && pergunta.badges.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {pergunta.badges.map((badge, i) => {
                                const ultimo = i === pergunta.badges!.length - 1;
                                return (
                                    <span
                                        key={badge}
                                        className={cn(
                                            "rounded-full px-4 py-1.5 text-xs font-semibold",
                                            ultimo
                                                ? "bg-[#0b1a5c] text-white"
                                                : "border border-[#0b1a5c] text-[#0b1a5c]"
                                        )}
                                    >
                                        {badge}
                                    </span>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
