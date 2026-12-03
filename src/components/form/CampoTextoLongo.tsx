import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Campo } from "./Campo";

type CampoTextoLongoProps = ComponentProps<"textarea"> & {
    rotulo: string;
    erro?: string;
    dica?: string;
    classeContainer?: string;
};

export function CampoTextoLongo({ id, rotulo, erro, dica, rows = 3, className, classeContainer, ...props }: CampoTextoLongoProps) {
    const idGerado = useId();
    const idCampo = id ?? idGerado;

    return (
        <Campo id={idCampo} rotulo={rotulo} erro={erro} dica={dica} className={classeContainer}>
            <textarea
                id={idCampo}
                rows={rows}
                aria-invalid={!!erro}
                aria-describedby={erro ? `${idCampo}-erro` : undefined}
                className={cn(
                    "w-full rounded-xl border px-4 py-3 text-base text-[#151520] placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60",
                    erro ? "border-red-600 bg-red-50 focus:ring-red-300" : "border-[#2a2275] bg-[#f6f5fc] focus:ring-[#0b3a78]/40",
                    className
                )}
                {...props}
            />
        </Campo>
    );
}
