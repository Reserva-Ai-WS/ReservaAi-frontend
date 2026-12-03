import { Botao, type VarianteBotao } from "@/components/base/Botao";
import { cn } from "@/lib/utils";

const LAYOUTS = {
    medio: "grid grid-cols-2 gap-4",
    grande: "mt-5 flex flex-col-reverse gap-3 sm:mt-[19px] sm:flex-row sm:gap-[23px]",
} as const;

type RodapeModalProps = {
    textoConfirmar: string;
    onCancelar: () => void;
    onConfirmar?: () => void;
    textoCancelar?: string;
    carregando?: boolean;
    textoCarregando?: string;
    confirmarDesabilitado?: boolean;
    varianteConfirmar?: VarianteBotao;
    tamanho?: keyof typeof LAYOUTS;
    className?: string;
};

export function RodapeModal({
    textoConfirmar,
    onCancelar,
    onConfirmar,
    textoCancelar = "Cancelar",
    carregando = false,
    textoCarregando,
    confirmarDesabilitado = false,
    varianteConfirmar = "primario",
    tamanho = "medio",
    className,
}: RodapeModalProps) {
    return (
        <div className={cn(LAYOUTS[tamanho], className)}>
            <Botao variante="secundario" tamanho={tamanho} disabled={carregando} onClick={onCancelar} className="flex-1">
                {textoCancelar}
            </Botao>
            <Botao
                type={onConfirmar ? "button" : "submit"}
                variante={varianteConfirmar}
                tamanho={tamanho}
                disabled={confirmarDesabilitado}
                carregando={carregando}
                textoCarregando={textoCarregando}
                onClick={onConfirmar}
                className="flex-1"
            >
                {textoConfirmar}
            </Botao>
        </div>
    );
}
