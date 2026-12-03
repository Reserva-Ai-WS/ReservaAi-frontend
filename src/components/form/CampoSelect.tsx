import { useId, type ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Campo, classeCampo, type TamanhoCampo } from "./Campo";

export type OpcaoSelect = { valor: string | number; rotulo: string };

type CampoSelectProps = Omit<ComponentProps<"select">, "children" | "size"> & {
    rotulo: string;
    opcoes: OpcaoSelect[];
    placeholder?: string;
    erro?: string;
    dica?: string;
    tamanho?: TamanhoCampo;
    classeContainer?: string;
};

export function CampoSelect({
    id, rotulo, opcoes, placeholder = "Selecione", erro, dica, tamanho = "medio", className, classeContainer, ...props
}: CampoSelectProps) {
    const idGerado = useId();
    const idCampo = id ?? idGerado;
    const vazio = props.value === undefined ? !props.defaultValue : props.value === "";

    return (
        <Campo id={idCampo} rotulo={rotulo} erro={erro} dica={dica} className={classeContainer}>
            <div className="relative">
                <select
                    id={idCampo}
                    aria-invalid={!!erro}
                    aria-describedby={erro ? `${idCampo}-erro` : undefined}
                    className={cn(classeCampo(erro, tamanho), "cursor-pointer appearance-none pr-11", vazio && "text-slate-400", className)}
                    {...props}
                >
                    <option value="" disabled>{placeholder}</option>
                    {opcoes.map((opcao) => (
                        <option key={opcao.valor} value={opcao.valor} className="text-[#151520]">{opcao.rotulo}</option>
                    ))}
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2" />
            </div>
        </Campo>
    );
}
