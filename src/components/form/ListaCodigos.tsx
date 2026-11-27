"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { BotaoIcone } from "@/components/base/BotaoIcone";
import { cn } from "@/lib/utils";
import { Campo, classeCampo } from "./Campo";

type ListaCodigosProps = {
    codigos: string[];
    onChange: (codigos: string[]) => void;
    id?: string;
    rotulo?: string;
    placeholder?: string;
    digitos?: number;
    disabled?: boolean;
    erro?: string;
};

export function ListaCodigos({
    codigos,
    onChange,
    id,
    rotulo = "Código",
    placeholder = "Digite o código (5 números)",
    digitos = 5,
    disabled = false,
    erro,
}: ListaCodigosProps) {
    const idGerado = useId();
    const idCampo = id ?? idGerado;
    const [digitado, setDigitado] = useState("");
    const completo = digitado.length === digitos;

    function adicionar() {
        const codigo = digitado.trim();
        if (disabled || codigo.length !== digitos) return;

        const repetido = codigos.some((existente) => existente.trim().toLowerCase() === codigo.toLowerCase());
        if (repetido) return;

        onChange([...codigos, codigo]);
        setDigitado("");
    }

    function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
        if (evento.key === "Enter") {
            evento.preventDefault();
            adicionar();
        }
    }

    function remover(indice: number) {
        if (disabled) return;
        onChange(codigos.filter((_, i) => i !== indice));
    }

    return (
        <Campo id={idCampo} rotulo={rotulo} erro={erro}>
            <div className="flex items-center gap-3 sm:gap-6">
                <input
                    id={idCampo}
                    type="text"
                    inputMode="numeric"
                    maxLength={digitos}
                    value={digitado}
                    onChange={(evento) => setDigitado(evento.target.value.replace(/\D/g, ""))}
                    onKeyDown={aoTeclar}
                    disabled={disabled}
                    placeholder={placeholder}
                    aria-invalid={!!erro}
                    aria-describedby={erro ? `${idCampo}-erro` : undefined}
                    className={cn(classeCampo(erro, "grande"), "min-w-0 flex-1")}
                />

                <BotaoIcone rotulo="Adicionar código" icone={Plus} onClick={adicionar} disabled={disabled || !completo} />
            </div>

            {codigos.length > 0 && (
                <ul className="mt-[18px] overflow-hidden rounded-[13px] border border-[#2a2275] bg-[#f6f5fc]">
                    {codigos.map((codigo, indice) => (
                        <li
                            key={`${codigo}-${indice}`}
                            className={cn("flex min-h-[54px] items-center gap-4 px-6", indice > 0 && "border-t border-[#7775a8]")}
                        >
                            <span className="w-[18px] shrink-0 text-[14px] text-[#999999]">{indice + 1}</span>
                            <span className="min-w-0 flex-1 break-all text-[16px] font-semibold text-[#151520]">{codigo}</span>
                            <BotaoIcone
                                rotulo={`Remover código ${codigo}`}
                                icone={Trash2}
                                variante="fantasma"
                                tamanho="pequeno"
                                onClick={() => remover(indice)}
                                disabled={disabled}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </Campo>
    );
}
