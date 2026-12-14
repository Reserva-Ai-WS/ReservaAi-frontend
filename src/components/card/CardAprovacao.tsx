import type { ReactNode } from "react";
import type { TipoReserva } from "@/features/reservas/types";
import { IconeRecurso } from "./IconeRecurso";

type CardAprovacaoProps = {
    tipo: TipoReserva;
    titulo: string;
    periodo: ReactNode;
    solicitante: ReactNode;
    selos?: ReactNode;
    acoes?: ReactNode;
};

export function CardAprovacao({ tipo, titulo, periodo, solicitante, selos, acoes }: CardAprovacaoProps) {
    return (
        <li className="rounded-xl border border-transparent bg-white p-4 shadow-sm transition hover:border-[#00004D]/40">
            <div className="flex items-start gap-3">
                <IconeRecurso tipo={tipo} tamanho="pequeno" />
                <div className="min-w-0">
                    <h3 className="truncate font-bold text-[#0b0b5e]">{titulo}</h3>
                    <p className="text-xs text-slate-600">{periodo}</p>
                </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">{solicitante}</p>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">{selos}</div>
                <div className="flex flex-wrap gap-2">{acoes}</div>
            </div>
        </li>
    );
}
