"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Pergunta } from "./dados";

interface PerguntaSimplesProps {
    pergunta: Pergunta;
}

export function PerguntaSimples({ pergunta }: PerguntaSimplesProps) {
    const [aberta, setAberta] = useState(false);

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
                className="flex w-full cursor-pointer items-start justify-between gap-3 px-5 py-4 text-left"
            >
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold tracking-wider text-[#9ca3af] uppercase">
                        {pergunta.categoriaLabel}
                    </span>
                    <span className="text-sm font-semibold text-[#0b1a5c]">
                        {pergunta.titulo}
                    </span>
                </div>
                <ChevronDown
                    size={18}
                    className={cn(
                        "mt-3 shrink-0 text-[#0b1a5c] transition-transform",
                        aberta && "rotate-180"
                    )}
                />
            </button>

            {aberta && (
                <p className="px-5 pb-5 text-sm leading-relaxed text-[#6b7280]">
                    {pergunta.resposta}
                </p>
            )}
        </div>
    );
}
