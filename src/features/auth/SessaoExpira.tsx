"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { logout } from "@/features/auth/api";

const LIMITE_TIMEOUT = 2 ** 31 - 1;

export function SessaoExpira({ expiraEm }: { expiraEm: number | null }) {
    const router = useRouter();

    useEffect(() => {
        if (expiraEm === null) return;

        let encerrada = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        async function encerrar() {
            if (encerrada) return;
            encerrada = true;
            await logout().catch(() => false);
            router.replace("/login");
            router.refresh();
        }

        function verificar() {
            if (Date.now() >= (expiraEm as number)) {
                void encerrar();
                return;
            }
            agendar();
        }

        function agendar() {
            const restante = (expiraEm as number) - Date.now();
            timer = setTimeout(verificar, Math.min(Math.max(restante, 0), LIMITE_TIMEOUT));
        }

        function aoVoltarParaAba() {
            if (document.visibilityState === "visible") verificar();
        }

        agendar();
        document.addEventListener("visibilitychange", aoVoltarParaAba);

        return () => {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", aoVoltarParaAba);
        };
    }, [expiraEm, router]);

    return null;
}
