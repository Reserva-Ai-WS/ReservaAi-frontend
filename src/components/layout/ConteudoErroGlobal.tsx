"use client";

import { useEffect } from "react";

export type ErroGlobalProps = {
    error: Error & { digest?: string };
    reset: () => void;
};

export function ConteudoErroGlobal({ error, reset }: ErroGlobalProps) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center text-[#151520]">
            <p className="text-sm font-semibold tracking-widest text-[#003078]">ERRO 500</p>
            <h1 className="text-2xl font-bold">O Reserva Aí está com problemas no momento</h1>
            <p className="max-w-md text-slate-600">Tente novamente em instantes. Se o problema continuar, avise a equipe responsável.</p>
            {error.digest && <p className="text-xs text-slate-400">Código do erro: {error.digest}</p>}
            <button
                type="button"
                onClick={reset}
                className="mt-2 h-12 rounded-xl bg-[#003078] px-6 text-white hover:bg-[#052b66]"
            >
                Tentar novamente
            </button>
        </main>
    );
}
