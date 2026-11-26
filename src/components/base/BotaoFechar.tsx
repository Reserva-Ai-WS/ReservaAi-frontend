import type { ComponentProps } from "react";
import { CircleX } from "lucide-react";
import { cn } from "@/lib/utils";

type BotaoFecharProps = Omit<ComponentProps<"button">, "children" | "type"> & {
    rotulo?: string;
};

export function BotaoFechar({ rotulo = "Fechar formulário", className, ...props }: BotaoFecharProps) {
    return (
        <button
            type="button"
            aria-label={rotulo}
            className={cn(
                "absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50 sm:right-[22px] sm:top-[26px]",
                className
            )}
            {...props}
        >
            <CircleX aria-hidden="true" className="h-[30px] w-[30px]" strokeWidth={2.4} />
        </button>
    );
}
