"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function AtualizarPeriodicamente({ intervaloMs = 5 * 60 * 1000 }: { intervaloMs?: number }) {
    const router = useRouter();

    useEffect(() => {
        const id = setInterval(() => router.refresh(), intervaloMs);

        function aoVoltarParaAba() {
            if (document.visibilityState === "visible") router.refresh();
        }

        document.addEventListener("visibilitychange", aoVoltarParaAba);
        return () => {
            clearInterval(id);
            document.removeEventListener("visibilitychange", aoVoltarParaAba);
        };
    }, [router, intervaloMs]);

    return null;
}
