import type { ComponentProps } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

type CampoBuscaProps = Omit<ComponentProps<"input">, "type"> & {
    rotulo: string;
    classeContainer?: string;
};

export function CampoBusca({ rotulo, className, classeContainer, ...props }: CampoBuscaProps) {
    return (
        <div className={cn("relative", classeContainer)}>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input
                aria-label={rotulo}
                className={cn(
                    "h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-[#151520] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0b3a78]/40",
                    className
                )}
                {...props}
            />
        </div>
    );
}
