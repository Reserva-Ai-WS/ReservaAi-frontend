import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type EstadoVazioProps = {
    descricao: ReactNode;
    titulo?: string;
    icone?: LucideIcon;
    acao?: ReactNode;
    className?: string;
};

export function EstadoVazio({ descricao, titulo, icone: Icone, acao, className }: EstadoVazioProps) {
    return (
        <div className={cn("flex flex-col items-center gap-2 px-4 py-12 text-center", className)}>
            {Icone && <Icone aria-hidden="true" data-testid="estado-vazio-icone" className="size-10 text-slate-400" />}
            {titulo && <p className="text-lg font-semibold text-[#00004D]">{titulo}</p>}
            <p className="max-w-sm text-sm text-slate-600">{descricao}</p>
            {acao && <div className="mt-2">{acao}</div>}
        </div>
    );
}
