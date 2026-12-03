import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type CaixaStatusProps = {
    variante?: "info" | "carregando" | "erro";
    acao?: ReactNode;
    className?: string;
    children: ReactNode;
};

export function CaixaStatus({ variante = "info", acao, className, children }: CaixaStatusProps) {
    if (variante === "erro") {
        return (
            <div className={cn("space-y-2 rounded-[13px] border border-red-300 bg-red-50 px-[23px] py-4", className)}>
                <p role="alert" className="text-[14px] text-red-700">{children}</p>
                {acao}
            </div>
        );
    }

    return (
        <div className={cn("space-y-2 rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[23px] py-5", className)}>
            <p role={variante === "carregando" ? "status" : undefined} className="text-[14px] text-[#5a5a6b]">
                {children}
            </p>
            {acao}
        </div>
    );
}
