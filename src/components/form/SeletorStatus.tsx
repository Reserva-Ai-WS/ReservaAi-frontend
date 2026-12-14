import { useId } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type SeletorStatusProps = {
    valor: boolean | null;
    onChange: (disponivel: boolean) => void;
    rotulo?: string;
    rotuloDisponivel?: string;
    rotuloIndisponivel?: string;
    disabled?: boolean;
    erro?: string;
};

export function SeletorStatus({
    valor,
    onChange,
    rotulo = "Status",
    rotuloDisponivel = "Disponível",
    rotuloIndisponivel = "Indisponível",
    disabled = false,
    erro,
}: SeletorStatusProps) {
    const idRotulo = useId();
    const opcoes = [
        { valor: true, texto: rotuloDisponivel, cores: "bg-[#5fdc8f] text-[#0b0b5e]" },
        { valor: false, texto: rotuloIndisponivel, cores: "bg-[#ee5648] text-white" },
    ];

    return (
        <div className="space-y-2">
            <p id={idRotulo} className="text-base font-semibold text-[#151520]">{rotulo}</p>

            <div role="group" aria-labelledby={idRotulo} className="grid grid-cols-2 gap-4 sm:gap-6">
                {opcoes.map((opcao) => {
                    const ativo = valor === opcao.valor;
                    return (
                        <button
                            key={opcao.texto}
                            type="button"
                            aria-pressed={ativo}
                            disabled={disabled}
                            onClick={() => onChange(opcao.valor)}
                            className={cn(
                                "flex h-[55px] cursor-pointer items-center justify-center gap-2 rounded-[13px] text-[16px] font-bold transition hover:brightness-95 hover:shadow-md disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:hover:shadow-none",
                                opcao.cores,
                                ativo ? "ring-4 ring-[#0b0b5e]/50" : valor !== null && "opacity-50 hover:opacity-80"
                            )}
                        >
                            {ativo && <Check aria-hidden="true" className="size-5" />}
                            {opcao.texto}
                        </button>
                    );
                })}
            </div>

            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
        </div>
    );
}
