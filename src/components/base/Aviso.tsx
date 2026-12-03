import type { ComponentProps } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTES = {
    info: { caixa: "bg-[#e8eef9] text-[#18314b]", icone: "fill-[#102e45] text-[#e8eef9]" },
    erro: { caixa: "bg-red-50 text-red-800", icone: "text-red-800" },
} as const;

type AvisoProps = ComponentProps<"div"> & {
    variante?: keyof typeof VARIANTES;
};

export function Aviso({ variante = "info", className, children, ...props }: AvisoProps) {
    const cores = VARIANTES[variante];
    return (
        <div
            className={cn(
                "flex min-h-[59px] items-center gap-3 rounded-[15px] px-[17px] py-3 text-[14px] leading-[18px]",
                cores.caixa,
                className
            )}
            {...props}
        >
            <Info aria-hidden="true" className={cn("size-5 shrink-0", cores.icone)} />
            <div className="min-w-0">{children}</div>
        </div>
    );
}
