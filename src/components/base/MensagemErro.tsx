import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function MensagemErro({ className, ...props }: ComponentProps<"p">) {
    return (
        <p
            role="alert"
            className={cn("rounded-xl bg-red-50 p-4 text-sm text-red-800", className)}
            {...props}
        />
    );
}
