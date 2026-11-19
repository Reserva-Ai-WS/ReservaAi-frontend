"use client";

import { SCROLL } from "@/lib/scrollbar";
import type { ReactNode } from "react";
import { CircleX, Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { ICON_BY_TYPE } from "./CancelarReserva";
import { StatusBadge } from "./StatusBadge";
import type { Reserva } from "./types";
import { ehSala, formatarDataHora, rotuloTipo } from "./utils";

const FONTE = "font-[family-name:var(--font-poppins)]";

function Campo({ rotulo, largo = false, children }: { rotulo: string; largo?: boolean; children: ReactNode }) {
    return (
        <div className={`space-y-[7px] ${largo ? "sm:col-span-2" : ""}`}>
            <dt className={`${FONTE} text-[16px] font-semibold leading-5 text-[#171721]`}>{rotulo}</dt>
            <dd className={`${FONTE} flex min-h-[55px] items-center rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] py-3 text-[16px] text-[#171721]`}>
                {children}
            </dd>
        </div>
    );
}

export function DetalhesDialog({ reserva, onClose }: { reserva: Reserva | null; onClose: () => void }) {
    const Icon = reserva ? ICON_BY_TYPE[reserva.tipo] : null;
    const dispositivo = reserva !== null && reserva.quantidade !== null;

    return (
        <Dialog open={!!reserva} onOpenChange={(aberto) => !aberto && onClose()}>
            <DialogContent
                showCloseButton={false}
                className={`max-h-[90dvh] w-[calc(100%-24px)] max-w-[646px] gap-0 overflow-y-auto ${SCROLL} rounded-[34px] border-0 bg-white p-0 ${FONTE} text-[#171721] shadow-none outline-none ring-0 sm:max-w-[646px]`}
            >
                {reserva && Icon && (
                    <div className="relative px-6 pb-7 pt-9 sm:px-[50px] sm:pb-[50px] sm:pt-[38px]">
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Fechar formulário"
                            className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer disabled:cursor-not-allowed items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                        >
                            <CircleX
                                className="h-[30px] w-[30px]"
                                strokeWidth={2.4}
                            />
                        </button>

                        <DialogHeader className="mb-[30px] gap-0 pr-9 text-left">
                            <DialogTitle className={`${FONTE} text-[27px] font-bold leading-tight tracking-[-0.7px] text-[#080b59] sm:text-[32px]`}>
                                Detalhes da reserva
                            </DialogTitle>
                            <DialogDescription className={`mt-2 ${FONTE} text-[16px] leading-5 text-[#171721]`}>
                                Reserva de {ehSala(reserva) ? "sala" : "dispositivo"}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="mb-[18px] flex items-center gap-4 rounded-[15px] bg-[#F4F5F8] p-4 sm:px-6">
                            <span
                                aria-hidden
                                className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-[#00064F] text-white"
                            >
                                <Icon className="size-7" />
                            </span>
                            <p className="min-w-0 flex-1 truncate text-lg font-semibold text-[#00064F] sm:text-xl">
                                {reserva.nome}
                            </p>
                            <StatusBadge status={reserva.status} />
                        </div>

                        <dl className="grid gap-[18px] sm:grid-cols-2">
                            <Campo rotulo="Tipo">{rotuloTipo(reserva)}</Campo>
                            {dispositivo && (
                                <Campo rotulo="Quantidade">
                                    {reserva.quantidade} {reserva.quantidade === 1 ? "unidade" : "unidades"}
                                </Campo>
                            )}
                            <Campo rotulo="Solicitada em" largo={dispositivo}>
                                {formatarDataHora(reserva.solicitadaEm)}
                            </Campo>
                            <Campo rotulo="Período de uso" largo>
                                {formatarDataHora(reserva.inicio)} até {formatarDataHora(reserva.fim)}
                            </Campo>
                            <Campo rotulo="Finalidade" largo>
                                {reserva.finalidade ?? "Não informada"}
                            </Campo>
                        </dl>

                        {reserva.status === "RECUSADA" && (
                            <div className="mt-[18px] flex min-h-[59px] items-center gap-3 rounded-[15px] bg-red-50 px-[17px] py-[12px] text-red-800">
                                <Info className="mt-[1px] h-[20px] w-[20px] shrink-0" />
                                <p className={`${FONTE} text-[14px] leading-[18px]`}>
                                    <b>Motivo da recusa:</b> {reserva.motivoRecusa ?? "Não informado"}
                                </p>
                            </div>
                        )}

                        <Button
                            type="button"
                            onClick={onClose}
                            className={`mt-6 h-[55px] w-full rounded-[13px] bg-[#073780] ${FONTE} text-[17px] font-semibold cursor-pointer text-white shadow-none hover:bg-[#052b66]`}
                        >
                            Fechar
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
