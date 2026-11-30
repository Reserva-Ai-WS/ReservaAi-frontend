import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type OpcaoFiltro<T extends string> = {
    valor: T;
    rotulo: string;
};

type FiltroSelectProps<T extends string> = {
    rotulo: string;
    opcoes: OpcaoFiltro<T>[];
    valor: T;
    onChange: (valor: T) => void;
    icone?: LucideIcon;
    className?: string;
};

export function FiltroSelect<T extends string>({ rotulo, opcoes, valor, onChange, icone: Icone, className }: FiltroSelectProps<T>) {
    return (
        <div
            className={cn(
                "relative flex h-9 items-center gap-2 rounded-lg border border-[#8E8EB5] bg-white px-3 focus-within:ring-2 focus-within:ring-[#00004D]/30",
                className
            )}
        >
            {Icone && <Icone aria-hidden="true" strokeWidth={2} className="size-4 shrink-0 text-[#00004D]" />}

            <select
                aria-label={rotulo}
                value={valor}
                onChange={(e) => onChange(e.target.value as T)}
                className="h-full cursor-pointer appearance-none !border-0 !bg-transparent !p-0 !pr-6 text-sm font-medium text-[#00004D] outline-none"
            >
                {opcoes.map((opcao) => (
                    <option key={opcao.valor} value={opcao.valor}>{opcao.rotulo}</option>
                ))}
            </select>

            <ChevronDown
                aria-hidden="true"
                strokeWidth={3}
                className="pointer-events-none absolute right-3 size-3.5 text-[#00004D]"
            />
        </div>
    );
}
