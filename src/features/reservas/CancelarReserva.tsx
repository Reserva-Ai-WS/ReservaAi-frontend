"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleX, DoorOpen, Headphones, Info, Laptop, Loader2, Tablet } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import type { Reserva, TipoReserva } from "./types";
import { SEGMENTO_API, formatarDataHora, lerProblema } from "./utils";

export const ICON_BY_TYPE: Record<TipoReserva, typeof DoorOpen> = {
    SALA: DoorOpen,
    TABLET: Tablet,
    NOTEBOOK: Laptop,
    HEADPHONE: Headphones,
};

// RN-09 and RN-13: what happens on cancel, per resource type
const AVISO_SALA = "Ao cancelar, a sala voltará a ficar disponível para o período.";
const AVISO_DISPOSITIVO = "Ao cancelar, a quantidade será devolvida ao estoque disponível.";

const FALLBACK_BY_STATUS: Record<number, string> = {
    401: "Sua sessão expirou. Entre novamente para continuar.",
    403: "Você só pode cancelar reservas criadas por você.",
    404: "Esta reserva não existe mais.",
    409: "Esta reserva não pode mais ser cancelada.",
    422: "Esta reserva não pode mais ser cancelada.",
};

/** DELETE /api/reservas/{segmento}/{id}. Lança Error com a mensagem pronta para exibir. */
export async function cancelarReserva({ id, tipo }: Pick<Reserva, "id" | "tipo">) {
    const response = await fetch(`/api/reservas/${SEGMENTO_API[tipo]}/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });

    if (response.ok) return; // 204, no body

    // RFC 7807: prefer `detail`, then a per-status fallback, then `title`
    const problem = await lerProblema(response);
    throw new Error(
        problem.detail ??
        FALLBACK_BY_STATUS[response.status] ??
        problem.title ??
        "Não foi possível cancelar a reserva.",
    );
}

/** Rooms show the time range; equipment also shows the reserved quantity. */
function descricao(reserva: Reserva) {
    const periodo = `${formatarDataHora(reserva.inicio)} até ${formatarDataHora(reserva.fim)}`;
    if (reserva.quantidade === null) return periodo;
    return `${periodo} . ${reserva.quantidade} ${reserva.quantidade === 1 ? "unidade" : "unidades"}`;
}

interface CancelarReservaDialogProps {
    /** null = fechado. */
    reserva: Reserva | null;
    onClose: () => void;
    /** Chamado depois do DELETE com sucesso (ex.: router.refresh()). */
    onCancelada: () => void;
    /** Optional context under the title (e.g. "Administrador - Usuários"). */
    subtitle?: string;
}

export function CancelarReservaDialog({ reserva, onClose, onCancelada, subtitle }: CancelarReservaDialogProps) {
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // X, ESC, outside click and "Voltar" all close without any request
    function closeDialog() {
        if (saving) return;
        setErrorMessage(null);
        onClose();
    }

    async function confirmar() {
        if (!reserva) return;
        setSaving(true);
        setErrorMessage(null);
        try {
            await cancelarReserva(reserva);
            toast.success("Reserva cancelada.");
            onCancelada();
        } catch (e) {
            setErrorMessage(e instanceof TypeError
                ? "Não foi possível conectar ao servidor."
                : (e as Error).message);
        } finally {
            setSaving(false);
        }
    }

    const Icon = reserva ? ICON_BY_TYPE[reserva.tipo] : null;

    return (
        <Dialog open={!!reserva} onOpenChange={(aberto) => !aberto && closeDialog()}>
            <DialogContent showCloseButton={false} className="bg-[#FFF] max-h-[90dvh] gap-6 overflow-y-auto rounded-3xl p-6 sm:max-w-xl sm:p-10">
                {reserva && Icon && (
                    <>
                        <button
                            type="button"
                            onClick={closeDialog}
                            disabled={saving}
                            aria-label="Fechar formulário"
                            className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer disabled:cursor-not-allowed items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                        >
                            <CircleX
                                className="h-[30px] w-[30px]"
                                strokeWidth={2.4}
                            />
                        </button>

                        <DialogHeader className="pr-8 text-left">
                            <DialogTitle className="text-3xl leading-tight font-bold text-[#00064F] sm:text-4xl">
                                Cancelar reserva
                            </DialogTitle>
                            <DialogDescription className="text-base text-[#1A1A1A]">
                                {subtitle ?? "Tem certeza de que deseja cancelar esta reserva?"}
                            </DialogDescription>
                        </DialogHeader>


                        {/* Reservation summary */}
                        <div className="rounded-2xl bg-[#F4F5F8] p-4 sm:px-9 sm:py-5">
                            <div className="flex items-center gap-4">
                                <span
                                    aria-hidden
                                    className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-[#00064F] text-white"
                                >
                                    <Icon className="size-7" />
                                </span>

                                <div className="min-w-0">
                                    <p className="truncate text-lg font-semibold text-[#00064F] sm:text-xl">
                                        {reserva.nome}
                                    </p>
                                    <p className="text-sm font-medium text-[#9A9CA6]">{descricao(reserva)}</p>
                                </div>
                            </div>

                            {reserva.finalidade && (
                                <p className="mt-3 text-sm font-medium text-[#9A9CA6]">{reserva.finalidade}</p>
                            )}
                        </div>

                        {/* Info notice */}
                        <div className="flex items-center gap-3 rounded-2xl bg-[#E8ECF7] px-5 py-4 text-sm text-[#0B1F33]">
                            <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                            <p>{reserva.tipo === "SALA" ? AVISO_SALA : AVISO_DISPOSITIVO}</p>
                        </div>

                        {errorMessage && (
                            <div
                                role="alert"
                                className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
                            >
                                {errorMessage}
                            </div>
                        )}

                        <DialogFooter className="gap-3 sm:gap-5">
                            <Button
                                type="button"
                                variant="outline"
                                className="h-12 flex-1 rounded-xl border-[#00064F] cursor-pointer  text-base font-semibold text-[#00064F]"
                                onClick={closeDialog}
                                disabled={saving}
                            >
                                Voltar
                            </Button>

                            <Button
                                type="button"
                                className="h-12 flex-1 rounded-xl bg-[#003078] cursor-pointer  text-base font-semibold text-white hover:bg-[#00307A]/90"
                                onClick={confirmar}
                                disabled={saving}
                                aria-busy={saving}
                            >
                                {saving && <Loader2 aria-hidden className="animate-spin" />}
                                {saving ? "Cancelando..." : "Cancelar reserva"}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
