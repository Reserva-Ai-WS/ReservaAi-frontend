import type { ReactNode, Ref } from "react";
import { SCROLL } from "@/lib/scrollbar";
import { cn } from "@/lib/utils";
import { MensagemErro } from "@/components/base/MensagemErro";

type TabelaListaProps = {
    colunas: ReactNode[];
    grade: string;
    erro?: string | null;
    vazio?: ReactNode;
    listaRef?: Ref<HTMLUListElement>;
    className?: string;
    children?: ReactNode;
};

export function TabelaLista({ colunas, grade, erro, vazio, listaRef, className, children }: TabelaListaProps) {
    return (
        <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white", className)}>
            <div className={cn("hidden shrink-0 bg-[#f1f5fb] px-[41px] py-3 text-sm font-bold uppercase text-[#00004D]", grade)}>
                {colunas.map((coluna, i) => <span key={i}>{coluna}</span>)}
            </div>

            {erro ? (
                <MensagemErro className="m-4">{erro}</MensagemErro>
            ) : vazio ? (
                vazio
            ) : (
                <ul ref={listaRef} className={cn("flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4", SCROLL)}>
                    {children}
                </ul>
            )}
        </div>
    );
}

type LinhaTabelaProps = {
    grade: string;
    onClick?: () => void;
    className?: string;
    children: ReactNode;
};

export function LinhaTabela({ grade, onClick, className, children }: LinhaTabelaProps) {
    return (
        <li
            onClick={onClick}
            className={cn(
                "shrink-0 rounded-xl border border-slate-300 bg-white p-4 md:px-6",
                onClick && "cursor-pointer transition-colors hover:bg-slate-50",
                grade,
                className
            )}
        >
            {children}
        </li>
    );
}
