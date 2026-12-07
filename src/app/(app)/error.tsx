"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Botao } from "@/components/base/Botao";
import { ERRO_SERVIDOR } from "@/lib/problem";

type ErroDaPaginaProps = {
    error: Error & { digest?: string };
    reset: () => void;
};

export default function ErroDaPagina({ error, reset }: ErroDaPaginaProps) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-sm font-semibold tracking-widest text-[#003078]">ERRO 500</p>
            <h1 className="text-2xl font-bold text-[#00004D]">Algo deu errado ao carregar esta página</h1>
            <p className="max-w-md text-slate-600">{ERRO_SERVIDOR}</p>
            {error.digest && <p className="text-xs text-slate-400">Código do erro: {error.digest}</p>}
            <Botao onClick={reset} className="mt-2 gap-2">
                <RotateCcw size={18} aria-hidden="true" />
                Tentar novamente
            </Botao>
        </div>
    );
}
