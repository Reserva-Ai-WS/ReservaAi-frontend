import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Campo, classeCampo, type TamanhoCampo } from "./Campo";

export type CampoTextoProps = Omit<ComponentProps<"input">, "size"> & {
    rotulo: string;
    erro?: string;
    dica?: string;
    tamanho?: TamanhoCampo;
    classeContainer?: string;
};

export function CampoTexto({ id, rotulo, erro, dica, tamanho = "medio", className, classeContainer, ...props }: CampoTextoProps) {
    const idGerado = useId();
    const idCampo = id ?? idGerado;

    return (
        <Campo id={idCampo} rotulo={rotulo} erro={erro} dica={dica} className={classeContainer}>
            <input
                id={idCampo}
                aria-invalid={!!erro}
                aria-describedby={erro ? `${idCampo}-erro` : undefined}
                className={cn(classeCampo(erro, tamanho), className)}
                {...props}
            />
        </Campo>
    );
}
