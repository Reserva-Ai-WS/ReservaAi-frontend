import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const VARIANTES = {
    sublinhado: "underline underline-offset-2 hover:opacity-70",
    discreto: "hover:underline disabled:no-underline",
} as const;

type BotaoLinkProps = ComponentProps<"button"> & {
    variante?: keyof typeof VARIANTES;
};

export function BotaoLink({ variante = "sublinhado", type = "button", className, ...props }: BotaoLinkProps) {
    return (
        <button
            type={type}
            className={cn(
                "cursor-pointer text-sm font-semibold text-[#073780] transition disabled:cursor-not-allowed disabled:opacity-50",
                VARIANTES[variante],
                className
            )}
            {...props}
        />
    );
}
