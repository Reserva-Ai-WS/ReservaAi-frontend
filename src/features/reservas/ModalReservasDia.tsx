"use client";

import { SCROLL } from "@/lib/scrollbar";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";
import { CircleX, Headphones, Info, Laptop, Tablet, Users, type LucideIcon } from "lucide-react";

export type TipoReserva = "SALA" | "TABLET" | "NOTEBOOK" | "HEADPHONE";

export type ReservaDoDia = {
    id: string;
    tipo: TipoReserva;
    nome: string;
    quantidade?: number;
    inicio: string;
    fim: string;
};

const ICONE: Record<TipoReserva, LucideIcon> = {
    SALA: Users,
    TABLET: Tablet,
    NOTEBOOK: Laptop,
    HEADPHONE: Headphones,
};

const FUSO = "America/Sao_Paulo";

const dataHora = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: FUSO,
});

const diaMes = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit", month: "2-digit", timeZone: FUSO,
});

const formatar = (iso: string) => dataHora.format(new Date(iso)).replace(",", "");

export function ModalReservasDia({ aberto, onFechar, dia, reservas }: {
    aberto: boolean; onFechar: () => void; dia: Date; reservas: ReservaDoDia[];
}) {
    return (
        <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
            <DialogContent
                showCloseButton={false}
                className={`max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10 ${SCROLL}`}
            >
                <DialogClose asChild>
                    <button
                        type="button"
                        onClick={onFechar}
                        aria-label="Fechar formulário"
                        className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer disabled:cursor-not-allowed items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                    >
                        <CircleX
                            className="h-[30px] w-[30px]"
                            strokeWidth={2.4}
                        />
                    </button>
                </DialogClose>

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Reservas do Dia</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">
                    Reserva - Dia {diaMes.format(dia)}
                </DialogDescription>

                {reservas.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#151520]/60">Nenhuma reserva neste dia.</p>
                ) : (
                    <ul className="mt-2 flex flex-col gap-4">
                        {reservas.map((r) => <CardReserva key={r.id} reserva={r} />)}
                    </ul>
                )}

                <div className="mt-6 flex items-center gap-3 rounded-xl bg-[#e8edfb] px-4 py-3 text-sm text-[#151520]">
                    <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                    <p>Não será possível fazer novas reservas neste dia para itens desta lista que já atingiram a quantidade máxima.</p>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function CardReserva({ reserva }: { reserva: ReservaDoDia }) {
    const Icone = ICONE[reserva.tipo];
    const sala = reserva.tipo === "SALA";

    return (
        <li className="flex items-center gap-4 rounded-2xl border border-[#0b0b5e]/25 px-4 py-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#e8edfb] text-[#2c4bd1]">
                <Icone className="size-6" />
            </span>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="truncate text-lg font-bold">{reserva.nome}</span>
                    {!sala && reserva.quantidade != null && (
                        <span className="text-sm">
                            <strong>{reserva.quantidade}</strong> {reserva.quantidade === 1 ? "unidade" : "unidades"}
                        </span>
                    )}
                </div>
                <p className="text-sm">{sala ? "Reserva de sala" : "Reserva de dispositivo"}</p>
            </div>

            <div className="shrink-0 text-right text-sm leading-tight">
                <p>{formatar(reserva.inicio)}</p>
                <p>até {formatar(reserva.fim)}</p>
            </div>
        </li>
    );
}
