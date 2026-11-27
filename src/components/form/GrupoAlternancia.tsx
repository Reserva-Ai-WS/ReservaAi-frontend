import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type OpcaoAlternancia<T extends string> = {
    valor: T;
    rotulo: string;
    icone?: LucideIcon;
};

type GrupoAlternanciaProps<T extends string> = {
    rotulo: string;
    opcoes: OpcaoAlternancia<T>[];
    valor: T;
    onChange: (valor: T) => void;
    disabled?: boolean;
    className?: string;
};

export function GrupoAlternancia<T extends string>({
    rotulo, opcoes, valor, onChange, disabled = false, className,
}: GrupoAlternanciaProps<T>) {
    return (
        <div role="group" aria-label={rotulo} className={cn("grid auto-cols-fr grid-flow-col gap-3 sm:gap-4", className)}>
            {opcoes.map(({ valor: opcao, rotulo: texto, icone: Icone }) => {
                const ativo = opcao === valor;
                return (
                    <button
                        key={opcao}
                        type="button"
                        aria-pressed={ativo}
                        disabled={disabled}
                        onClick={() => onChange(opcao)}
                        className={cn(
                            "flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-[13px] border px-2 py-2 text-center text-[13px] font-semibold leading-tight transition disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:text-[15px]",
                            ativo
                                ? "border-[#003078] bg-[#003078] text-white"
                                : "border-[#272477] bg-[#f7f7fb] text-[#073780] hover:bg-[#eef1f8]"
                        )}
                    >
                        {Icone && <Icone aria-hidden="true" className="size-5" />}
                        {texto}
                    </button>
                );
            })}
        </div>
    );
}
