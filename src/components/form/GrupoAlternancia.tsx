import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type OpcaoAlternancia<T extends string> = {
    valor: T;
    rotulo: string;
    icone?: LucideIcon;
};

export const TAMANHOS_ALTERNANCIA = {
    grande: {
        grupo: "grid auto-cols-fr grid-flow-col gap-3 sm:gap-4",
        botao: "min-h-[48px] justify-center gap-1.5 rounded-[13px] px-2 py-2 text-center text-[13px] font-semibold leading-tight sm:gap-2 sm:text-[15px]",
        icone: "size-5",
        ativo: "border-[#003078] bg-[#003078] text-white",
        inativo: "border-[#272477] bg-[#f7f7fb] text-[#073780] hover:bg-[#eef1f8]",
    },
    compacto: {
        grupo: "flex flex-wrap gap-2",
        botao: "h-9 gap-2 rounded-lg px-3 text-base font-medium",
        icone: "size-4",
        ativo: "border-[#0b3a78] bg-[#0b3a78] text-white",
        inativo: "border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    },
} as const;

type GrupoAlternanciaProps<T extends string> = {
    rotulo: string;
    opcoes: OpcaoAlternancia<T>[];
    valor: T;
    onChange: (valor: T) => void;
    disabled?: boolean;
    tamanho?: keyof typeof TAMANHOS_ALTERNANCIA;
    className?: string;
};

export function GrupoAlternancia<T extends string>({
    rotulo, opcoes, valor, onChange, disabled = false, tamanho = "grande", className,
}: GrupoAlternanciaProps<T>) {
    const estilo = TAMANHOS_ALTERNANCIA[tamanho];

    return (
        <div role="group" aria-label={rotulo} className={cn(estilo.grupo, className)}>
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
                            "inline-flex cursor-pointer items-center border transition disabled:cursor-not-allowed disabled:opacity-50",
                            estilo.botao,
                            ativo ? estilo.ativo : estilo.inativo
                        )}
                    >
                        {Icone && <Icone aria-hidden="true" className={estilo.icone} />}
                        {texto}
                    </button>
                );
            })}
        </div>
    );
}
