"use client";

import { DoorOpen, Info, Laptop, Loader2, Tablet, Headphones } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";


import { SEGMENTO_API } from "@/features/reservas/utils";

type TipoReserva = keyof typeof SEGMENTO_API;


export interface Reservation {
    id: string;
    type: TipoReserva;
    resourceName: string;
    /** ISO date (YYYY-MM-DD) */
    date: string;
    /** HH:mm — salas only */
    startTime?: string;
    /** HH:mm — salas only */
    endTime?: string;
    /** Reserved quantity — tablets and notebooks only */
    quantity?: number;
    userName: string;
    role: string;
    purpose: string;
}

const ICON_BY_TYPE: Record<TipoReserva, typeof DoorOpen> = {
    SALA: DoorOpen,
    TABLET: Tablet,
    NOTEBOOK: Laptop,
    HEADPHONE: Headphones,
};

// RN-09 and RN-13: what happens on cancel, per resource type
const NOTICE_BY_TYPE: Record<TipoReserva, string> = {
    SALA: "Ao cancelar, a sala voltará a ficar disponível para o período.",
    TABLET: "Ao cancelar, a quantidade será devolvida ao estoque disponível.",
    NOTEBOOK: "Ao cancelar, a quantidade será devolvida ao estoque disponível.",
    HEADPHONE: "Ao cancelar, a quantidade será devolvida ao estoque disponível.",
};

function formatDate(iso: string) {
    // Avoids timezone shifts by not using new Date("YYYY-MM-DD")
    const [year, month, day] = iso.slice(0, 10).split("-");
    return `${day}/${month}/${year}`;
}

/** Rooms show the time range; equipment shows the reserved quantity. */
function formatPeriodOrQuantity(reservation: Reservation) {
    if (reservation.type === "SALA" && reservation.startTime && reservation.endTime) {
        return `${reservation.startTime} às ${reservation.endTime}`;
    }
    const quantity = reservation.quantity ?? 0;
    return `${quantity} ${quantity === 1 ? "unidade" : "unidades"}`;
}

interface CancelarReservaDialogProps {
    open: boolean;
    /** Keep it set after closing so the exit animation doesn't show empty content. */
    reservation: Reservation | null;
    onOpenChange: (open: boolean) => void;
    /** Runs the DELETE. The dialog itself makes no request. */
    onConfirm: () => void;
    /** Shows the spinner and blocks closing/double submit. */
    isLoading?: boolean;
    /** API error message (RFC 7807 `detail`). */
    errorMessage?: string;
    /** Optional context under the title (e.g. "Administrador - Usuários"). */
    subtitle?: string;
}

const FALLBACK_BY_STATUS: Record<number, string> = {
    401: "Sua sessão expirou. Entre novamente para continuar.",
    403: "Você só pode cancelar reservas criadas por você.",
    404: "Esta reserva não existe mais.",
    409: "Esta reserva não pode mais ser cancelada.",
    422: "Esta reserva não pode mais ser cancelada.",
};

export async function cancelarReserva({ id, type }: Pick<Reservation, "id" | "type">) {
    const response = await fetch(
        `/api/reservas/${SEGMENTO_API[type]}/${encodeURIComponent(id)}`,
        { method: "DELETE" },
    );

    if (response.ok) return; // 204, no body

    // RFC 7807: prefer `detail`, then `title`, then a per-status fallback
    const problem = await response.json().catch(() => ({}));
    throw new Error(
        problem.detail ??
        FALLBACK_BY_STATUS[response.status] ??
        problem.title ??
        "Não foi possível cancelar a reserva.",
    );
}

export function CancelarReservaDialog({
                                          open,
                                          reservation,
                                          onOpenChange,
                                          onConfirm,
                                          isLoading = false,
                                          errorMessage,
                                          subtitle,
                                      }: CancelarReservaDialogProps) {
    // X, ESC, outside click and "Manter reserva" all close without any request
    function handleOpenChange(next: boolean) {
        if (isLoading) return;
        onOpenChange(next);
    }

    const Icon = reservation ? ICON_BY_TYPE[reservation.type] : null;

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="bg-[#FFF] max-h-[90dvh] gap-6 overflow-y-auto rounded-3xl p-6 sm:max-w-xl sm:p-10">
                {reservation && Icon && (
                    <>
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
                                        {reservation.resourceName}
                                    </p>
                                    <p className="text-sm font-medium text-[#9A9CA6]">
                                        {formatDate(reservation.date)} . {formatPeriodOrQuantity(reservation)}
                                    </p>
                                </div>
                            </div>

                            <p className="mt-3 text-sm font-medium text-[#9A9CA6]">
                                {reservation.userName} . {reservation.role} . {reservation.purpose}
                            </p>
                        </div>

                        {/* Info notice */}
                        <div className="flex items-center gap-3 rounded-2xl bg-[#E8ECF7] px-5 py-4 text-sm text-[#0B1F33]">
                            <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                            <p>{NOTICE_BY_TYPE[reservation.type]}</p>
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
                                className="h-12 flex-1 rounded-xl border-[#00064F] text-base font-semibold text-[#00064F]"
                                onClick={() => handleOpenChange(false)}
                                disabled={isLoading}
                            >
                                Cancelar
                            </Button>

                            <Button
                                type="button"
                                className="h-12 flex-1 rounded-xl bg-[#003078] text-base font-semibold text-white hover:bg-[#00307A]/90"
                                onClick={onConfirm}
                                disabled={isLoading}
                                aria-busy={isLoading}
                            >
                                {isLoading && <Loader2 aria-hidden className="animate-spin" />}
                                {isLoading ? "Cancelando..." : "Salvar Alterações"}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
