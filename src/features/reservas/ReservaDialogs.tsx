"use client";

import type { ReactNode } from "react";

import { ICON_BY_TYPE } from "./CancelarReserva";
import { StatusBadge } from "./StatusBadge";
import type { Reserva } from "./types";
import { ehSala, formatarDataHora, rotuloTipo } from "./utils";
import { Aviso } from "@/components/base/Aviso";
import { Botao } from "@/components/base/Botao";
import { ModalBase } from "@/components/modal/ModalBase";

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
        <ModalBase
            aberto={!!reserva}
            onFechar={onClose}
            titulo="Detalhes da reserva"
            subtitulo={reserva ? `Reserva de ${ehSala(reserva) ? "sala" : "dispositivo"}` : undefined}
            tamanho="grande"
        >
            {reserva && Icon && (
                <>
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
                        <Aviso variante="erro" className="mt-[18px]">
                            <p><b>Motivo da recusa:</b> {reserva.motivoRecusa ?? "Não informado"}</p>
                        </Aviso>
                    )}

                    <Botao tamanho="grande" onClick={onClose} className="mt-6 w-full">Fechar</Botao>
                </>
            )}
        </ModalBase>
    );
}
