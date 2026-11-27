"use client";

import type { FormEventHandler, ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { SCROLL } from "@/lib/scrollbar";
import { cn } from "@/lib/utils";

export const ESTILOS_MODAL = {
    medio: {
        conteudo: "max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10",
        corpo: "contents",
        cabecalho: "flex flex-col gap-2 pr-8 text-left",
        titulo: "text-3xl font-bold leading-tight text-[#0b0b5e] sm:text-4xl",
        subtitulo: "text-base text-[#151520]",
    },
    grande: {
        conteudo: "max-h-[92vh] w-[calc(100%-24px)] max-w-[646px] gap-0 overflow-y-auto rounded-[34px] border-0 bg-white p-0 font-[family-name:var(--font-poppins)] text-[#171721] shadow-none outline-none ring-0 sm:max-w-[646px]",
        corpo: "relative block px-6 pb-7 pt-9 sm:px-[50px] sm:pb-[50px] sm:pt-[38px]",
        cabecalho: "mb-[39px] flex flex-col pr-9 text-left",
        titulo: "text-[27px] font-bold leading-tight tracking-[-0.7px] text-[#080b59] sm:text-[32px]",
        subtitulo: "mt-2 text-[16px] leading-5 text-[#171721]",
    },
} as const;

export type TamanhoModal = keyof typeof ESTILOS_MODAL;

type ModalBaseProps = {
    aberto: boolean;
    onFechar: () => void;
    titulo: ReactNode;
    subtitulo?: ReactNode;
    tamanho?: TamanhoModal;
    bloqueado?: boolean;
    onSubmit?: FormEventHandler<HTMLFormElement>;
    noValidate?: boolean;
    className?: string;
    children?: ReactNode;
};

export function ModalBase({
    aberto,
    onFechar,
    titulo,
    subtitulo,
    tamanho = "medio",
    bloqueado = false,
    onSubmit,
    noValidate,
    className,
    children,
}: ModalBaseProps) {
    const estilo = ESTILOS_MODAL[tamanho];

    function pedirFechamento() {
        if (!bloqueado) onFechar();
    }

    const conteudo = (
        <>
            <BotaoFechar onClick={pedirFechamento} disabled={bloqueado} />

            <div className={estilo.cabecalho}>
                <DialogTitle className={estilo.titulo}>{titulo}</DialogTitle>
                {subtitulo && <DialogDescription className={estilo.subtitulo}>{subtitulo}</DialogDescription>}
            </div>

            {children}
        </>
    );

    return (
        <Dialog open={aberto} onOpenChange={(abrir) => { if (!abrir) pedirFechamento(); }}>
            <DialogContent
                showCloseButton={false}
                className={cn(estilo.conteudo, SCROLL, className)}
                onInteractOutside={(evento) => { if (bloqueado) evento.preventDefault(); }}
                onEscapeKeyDown={(evento) => { if (bloqueado) evento.preventDefault(); }}
            >
                {onSubmit ? (
                    <form onSubmit={onSubmit} noValidate={noValidate} className={estilo.corpo}>{conteudo}</form>
                ) : (
                    <div className={estilo.corpo}>{conteudo}</div>
                )}
            </DialogContent>
        </Dialog>
    );
}
