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
                "filtro-caixa relative flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-[#0b3a78]/40",
                className
            )}
        >
            {Icone && <Icone aria-hidden="true" strokeWidth={2} className="size-4 shrink-0 text-slate-500" />}

            <select
                aria-label={rotulo}
                value={valor}
                onChange={(e) => onChange(e.target.value as T)}
                className="campo-select filtro-select peer h-full min-w-0 flex-1 cursor-pointer appearance-none truncate !border-0 !bg-transparent !p-0 !pr-6 text-sm text-[#151520] outline-none"
            >
                {opcoes.map((opcao) => (
                    <option key={opcao.valor} value={opcao.valor} className="text-[#151520]">{opcao.rotulo}</option>
                ))}
            </select>

            <ChevronDown
                aria-hidden="true"
                strokeWidth={2.5}
                className="seta-select pointer-events-none absolute right-3 size-4 text-slate-500"
            />
        </div>
    );
}
