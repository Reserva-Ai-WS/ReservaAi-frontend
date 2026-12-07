"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { logout } from "@/features/auth/api";

const LIMITE_TIMEOUT = 2 ** 31 - 1;

export const AVISO_ANTES_DE_EXPIRAR_MS = 2 * 60 * 1000;
export const MENSAGEM_AVISO_EXPIRACAO = "Sua sessão expira em 2 minutos. Salve o que estiver fazendo para não perder os dados.";

export function SessaoExpira({ expiraEm }: { expiraEm: number | null }) {
    const router = useRouter();

    useEffect(() => {
        if (expiraEm === null) return;

        let encerrada = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let aviso: ReturnType<typeof setTimeout> | undefined;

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

        function agendarAviso() {
            const ateOAviso = (expiraEm as number) - AVISO_ANTES_DE_EXPIRAR_MS - Date.now();
            if (ateOAviso <= 0 || ateOAviso > LIMITE_TIMEOUT) return;
            aviso = setTimeout(() => {
                toast.warning(MENSAGEM_AVISO_EXPIRACAO, { id: "aviso-expiracao", duration: 10_000 });
            }, ateOAviso);
        }

        agendar();
        agendarAviso();
        document.addEventListener("visibilitychange", aoVoltarParaAba);

        return () => {
            clearTimeout(timer);
            clearTimeout(aviso);
            document.removeEventListener("visibilitychange", aoVoltarParaAba);
        };
    }, [expiraEm, router]);

    return null;
}
