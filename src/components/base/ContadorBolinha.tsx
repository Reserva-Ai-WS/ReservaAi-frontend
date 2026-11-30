import { cn } from "@/lib/utils";

type ContadorBolinhaProps = {
    total: number;
    unidade?: string;
    className?: string;
};

export function ContadorBolinha({ total, unidade = "itens", className }: ContadorBolinhaProps) {
    return (
        <span
            aria-label={`${total} ${unidade}`}
            className={cn(
                "grid h-5 min-w-5 place-items-center rounded-full bg-[#0b0b5e] px-1.5 text-xs font-semibold text-white",
                className
            )}
        >
            {total}
        </span>
    );
}
