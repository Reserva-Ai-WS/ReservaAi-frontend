import { useId, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Campo, classeCampo } from "./Campo";

type SeletorQuantidadeProps = {
    id?: string;
    rotulo: string;
    valor: number;
    onChange: (valor: number) => void;
    min?: number;
    max?: number | null;
    disabled?: boolean;
    aumentarDesabilitado?: boolean;
    erro?: string;
    children?: ReactNode;
};

const BOTAO = "grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#2a2275] bg-white text-[#0b0b5e] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

export function SeletorQuantidade({
    id, rotulo, valor, onChange, min = 1, max = null, disabled = false, aumentarDesabilitado = false, erro, children,
}: SeletorQuantidadeProps) {
    const idGerado = useId();
    const idCampo = id ?? idGerado;
    const noMaximo = max !== null && valor >= max;

    function digitar(texto: string) {
        const numero = Number(texto.replace(/\D/g, "").slice(0, 4));
        if (numero < min) return onChange(min);
        onChange(max !== null && max >= min && numero > max ? max : numero);
    }

    return (
        <Campo id={idCampo} rotulo={rotulo} erro={erro}>
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    aria-label={`Diminuir ${rotulo.toLowerCase()}`}
                    className={BOTAO}
                    disabled={disabled || valor <= min}
                    onClick={() => onChange(Math.max(min, valor - 1))}
                >
                    <Minus aria-hidden="true" className="size-4" />
                </button>
                <input
                    id={idCampo}
                    inputMode="numeric"
                    value={String(valor)}
                    disabled={disabled}
                    onChange={(e) => digitar(e.target.value)}
                    aria-invalid={!!erro}
                    aria-describedby={erro ? `${idCampo}-erro` : undefined}
                    className={cn(classeCampo(erro), "w-24 shrink-0 px-2 text-center")}
                />
                <button
                    type="button"
                    aria-label={`Aumentar ${rotulo.toLowerCase()}`}
                    className={BOTAO}
                    disabled={disabled || aumentarDesabilitado || noMaximo}
                    onClick={() => onChange(valor + 1)}
                >
                    <Plus aria-hidden="true" className="size-4" />
                </button>
                {children}
            </div>
        </Campo>
    );
}
