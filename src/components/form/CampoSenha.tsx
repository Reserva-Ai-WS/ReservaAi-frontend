"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Campo, classeCampo } from "./Campo";
import type { CampoTextoProps } from "./CampoTexto";

export function CampoSenha({ id, rotulo, erro, dica, tamanho = "medio", className, classeContainer, ...props }: Omit<CampoTextoProps, "type">) {
    const idGerado = useId();
    const idCampo = id ?? idGerado;
    const [mostrar, setMostrar] = useState(false);

    return (
        <Campo id={idCampo} rotulo={rotulo} erro={erro} dica={dica} className={classeContainer}>
            <div className="relative">
                <input
                    id={idCampo}
                    type={mostrar ? "text" : "password"}
                    aria-invalid={!!erro}
                    aria-describedby={erro ? `${idCampo}-erro` : undefined}
                    className={cn(classeCampo(erro, tamanho), "pr-11", className)}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setMostrar((atual) => !atual)}
                    aria-label={mostrar ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#4b3f8a]"
                >
                    {mostrar ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                </button>
            </div>
        </Campo>
    );
}
