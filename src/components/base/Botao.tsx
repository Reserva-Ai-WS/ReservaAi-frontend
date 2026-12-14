import type { ComponentProps } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const VARIANTES_BOTAO = {
    primario: "bg-[#003078] text-white hover:bg-[#052b66]",
    secundario: "border border-[#272477] bg-white text-[#080b59] hover:bg-[#f7f7fb]",
    perigo: "bg-red-600 text-white hover:bg-red-700",
} as const;

export const TAMANHOS_BOTAO = {
    grande: "h-[55px] rounded-[13px] px-4 text-[17px]",
    medio: "h-12 rounded-xl px-4 text-base",
    compacto: "h-10 rounded-lg px-4 text-sm",
    pequeno: "h-8 rounded-lg px-6 text-xs",
} as const;

export type VarianteBotao = keyof typeof VARIANTES_BOTAO;
export type TamanhoBotao = keyof typeof TAMANHOS_BOTAO;

type BotaoProps = ComponentProps<"button"> & {
    variante?: VarianteBotao;
    tamanho?: TamanhoBotao;
    carregando?: boolean;
    textoCarregando?: string;
};

export function Botao({
    variante = "primario",
    tamanho = "medio",
    carregando = false,
    textoCarregando,
    type = "button",
    disabled,
    className,
    children,
    ...props
}: BotaoProps) {
    return (
        <button
            type={type}
            disabled={disabled || carregando}
            aria-busy={carregando || undefined}
            className={cn(
                "inline-flex cursor-pointer items-center justify-center gap-2 font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#073780]/40 focus-visible:ring-offset-2 hover:-translate-y-px hover:shadow-md active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none",
                VARIANTES_BOTAO[variante],
                TAMANHOS_BOTAO[tamanho],
                className
            )}
            {...props}
        >
            {carregando && <Loader2 aria-hidden="true" data-testid="botao-carregando" className="size-4 animate-spin" />}
            {carregando && textoCarregando ? textoCarregando : children}
        </button>
    );
}
