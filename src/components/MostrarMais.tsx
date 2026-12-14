import { ChevronDown } from "lucide-react";
import { Botao } from "@/components/base/Botao";

type Props = {
    mostrando: number;
    total: number;
    onMostrarMais: () => void;
    passo?: number;
    unidade?: [singular: string, plural: string];
};

export function MostrarMais({ mostrando, total, onMostrarMais, passo = 10, unidade = ["item", "itens"] }: Props) {
    if (total === 0) return null;

    const restantes = total - mostrando;

    return (
        <div className="flex shrink-0 flex-col items-center gap-3 pt-4">
            <p aria-live="polite" className="text-sm text-[#151520]">
                Mostrando {mostrando} de {total} {total === 1 ? unidade[0] : unidade[1]}
            </p>

            {restantes > 0 && (
                <Botao variante="secundario" tamanho="compacto" onClick={onMostrarMais} className="w-full">
                    Mostrar mais ({Math.min(passo, restantes)})
                    <ChevronDown aria-hidden="true" className="size-4" />
                </Botao>
            )}
        </div>
    );
}
