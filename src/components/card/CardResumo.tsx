import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type CardResumoProps = {
    icone: ReactNode;
    titulo: ReactNode;
    subtitulo?: ReactNode;
    detalhe?: ReactNode;
    acessorio?: ReactNode;
    className?: string;
};

export function CardResumo({ icone, titulo, subtitulo, detalhe, acessorio, className }: CardResumoProps) {
    return (
        <div className={cn("rounded-2xl bg-[#F4F5F8] p-4 sm:px-6 sm:py-5", className)}>
            <div className="flex items-center gap-4">
                {icone}

                <div className="min-w-0 flex-1">
                    <p className="break-words text-lg font-semibold text-[#00064F] sm:text-xl">{titulo}</p>
                    {subtitulo && <p className="mt-0.5 break-words text-sm font-medium text-[#9A9CA6]">{subtitulo}</p>}
                </div>

                {acessorio}
            </div>

            {detalhe && <p className="mt-3 break-words text-sm font-medium text-[#9A9CA6]">{detalhe}</p>}
        </div>
    );
}
