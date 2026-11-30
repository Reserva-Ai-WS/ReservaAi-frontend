import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const CORES_SELO = {
    azul: "bg-blue-100 text-blue-700",
    violeta: "bg-violet-100 text-violet-700",
    marinho: "bg-[#e1e7f5] text-[#0b0b5e]",
    verde: "bg-[#d6f5e3] text-[#0b5b2e]",
    vermelho: "bg-[#fde0dd] text-[#9b1c12]",
} as const;

export const FORMATOS_SELO = {
    etiqueta: "h-7 gap-1.5 rounded-lg px-2.5 text-xs",
    etiquetaPequena: "h-6 gap-1 rounded-md px-2 text-[11px]",
    pilula: "h-6 gap-1 rounded-full px-2.5 text-xs",
} as const;

export type CorSelo = keyof typeof CORES_SELO;
export type FormatoSelo = keyof typeof FORMATOS_SELO;

type SeloProps = ComponentProps<"span"> & {
    cor?: CorSelo;
    formato?: FormatoSelo;
};

export function Selo({ cor, formato = "etiqueta", className, ...props }: SeloProps) {
    return (
        <span
            className={cn(
                "inline-flex w-fit shrink-0 items-center font-semibold",
                FORMATOS_SELO[formato],
                cor && CORES_SELO[cor],
                className
            )}
            {...props}
        />
    );
}
