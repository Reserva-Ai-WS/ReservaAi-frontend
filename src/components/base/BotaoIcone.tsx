import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const VARIANTES_BOTAO_ICONE = {
    primario: "rounded-[13px] bg-[#003078] text-white hover:bg-[#052b66]",
    fantasma: "rounded-md text-[#252525] hover:bg-gray-200",
    contorno: "rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
} as const;

export const TAMANHOS_BOTAO_ICONE = {
    grande: { caixa: "size-[55px]", icone: "size-8" },
    medio: { caixa: "size-9", icone: "size-4" },
    pequeno: { caixa: "size-8", icone: "size-5" },
    mini: { caixa: "size-6", icone: "size-[18px]" },
} as const;

type BotaoIconeProps = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
    rotulo: string;
    icone: LucideIcon;
    variante?: keyof typeof VARIANTES_BOTAO_ICONE;
    tamanho?: keyof typeof TAMANHOS_BOTAO_ICONE;
};

export function BotaoIcone({
    rotulo,
    icone: Icone,
    variante = "primario",
    tamanho = "grande",
    type = "button",
    className,
    ...props
}: BotaoIconeProps) {
    const medidas = TAMANHOS_BOTAO_ICONE[tamanho];

    return (
        <button
            type={type}
            aria-label={rotulo}
            title={rotulo}
            className={cn(
                "flex shrink-0 cursor-pointer items-center justify-center transition disabled:cursor-not-allowed disabled:opacity-50",
                medidas.caixa,
                VARIANTES_BOTAO_ICONE[variante],
                className
            )}
            {...props}
        >
            <Icone aria-hidden="true" className={medidas.icone} strokeWidth={2.5} />
        </button>
    );
}
