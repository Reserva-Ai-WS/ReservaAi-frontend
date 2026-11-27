import { DoorOpen, Headphones, Laptop, Tablet, type LucideIcon } from "lucide-react";
import type { TipoReserva } from "@/features/reservas/types";
import { cn } from "@/lib/utils";

export const ICONES_RECURSO: Record<TipoReserva, LucideIcon> = {
    SALA: DoorOpen,
    TABLET: Tablet,
    NOTEBOOK: Laptop,
    HEADPHONE: Headphones,
};

export const VARIANTES_ICONE = {
    escuro: "rounded-lg bg-[#00064F] text-white",
    claro: "rounded-full bg-[#e8edfb] text-[#2c4bd1]",
} as const;

export const TAMANHOS_ICONE = {
    pequeno: { caixa: "size-10", icone: "size-5" },
    medio: { caixa: "size-12", icone: "size-6" },
    grande: { caixa: "size-14", icone: "size-7" },
} as const;

type IconeRecursoProps = {
    tipo: TipoReserva;
    variante?: keyof typeof VARIANTES_ICONE;
    tamanho?: keyof typeof TAMANHOS_ICONE;
    className?: string;
};

export function IconeRecurso({ tipo, variante = "escuro", tamanho = "grande", className }: IconeRecursoProps) {
    const Icone = ICONES_RECURSO[tipo];
    const medidas = TAMANHOS_ICONE[tamanho];

    return (
        <span
            aria-hidden="true"
            data-tipo={tipo}
            className={cn("grid shrink-0 place-items-center", medidas.caixa, VARIANTES_ICONE[variante], className)}
        >
            <Icone className={medidas.icone} />
        </span>
    );
}
