"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, CircleX, Info } from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { cn } from "@/lib/utils";
import { roomsApi, type RoomResponse } from "./RoomsAPI";

interface Props {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    role: string;
}

const FONTE = "font-[family-name:var(--font-poppins)]";

const STATUS = [
    { valor: true, rotulo: "Disponível", classe: "bg-[#5fdc8f] text-[#0b0b5e]" },
    { valor: false, rotulo: "Indisponível", classe: "bg-[#ee5648] text-white" },
];

export function ModalAlterarSala({ open, onOpenChange, role }: Props) {
    const canManageRooms = role === "WEG";
    const router = useRouter();

    // null = ainda carregando; a lista é buscada de novo a cada abertura
    const [rooms, setRooms] = useState<RoomResponse[] | null>(null);
    const [roomId, setRoomId] = useState("");
    const [disponivel, setDisponivel] = useState<boolean | null>(null);
    const [erroStatus, setErroStatus] = useState<string | null>(null);
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const loading = rooms === null;

    useEffect(() => {
        if (!open || !canManageRooms) return;

        roomsApi
            .list()
            .then(setRooms)
            .catch((error) => {
                setRooms([]);
                toast.error(error instanceof Error ? error.message : "Erro ao carregar as salas.");
            });
    }, [open, canManageRooms]);

    function resetForm() {
        setRooms(null);
        setRoomId("");
        setDisponivel(null);
        setErroStatus(null);
        setErroGeral(null);
    }

    function closeDialog() {
        if (saving) return;

        resetForm();
        onOpenChange(false);
    }

    function escolherStatus(valor: boolean) {
        setDisponivel(valor);
        setErroStatus(null);
        setErroGeral(null);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!roomId) return;
        if (disponivel === null) {
            setErroStatus("Selecione o status.");
            return;
        }

        setSaving(true);
        setErroGeral(null);

        try {
            const res = await fetch(`/api/salas/${encodeURIComponent(roomId)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ disponivel }),
            });

            if (res.ok) {
                toast.success(disponivel ? "Sala marcada como disponível." : "Sala marcada como indisponível.");
                resetForm();
                onOpenChange(false);
                router.refresh();
                return;
            }

            const problema = await lerProblema(res);
            const doStatus = problema.errors?.find((x) => x.field === "available")?.message;
            if (doStatus) setErroStatus(doStatus);
            else setErroGeral(mensagemDe(problema, "Não foi possível alterar a sala."));
        } catch {
            setErroGeral("Não foi possível conectar ao servidor. Tente novamente em instantes.");
        } finally {
            setSaving(false);
        }
    }

    if (!canManageRooms) {
        return null;
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) {
                    closeDialog();
                }
            }}
        >
            <DialogContent
                showCloseButton={false}
                className={`w-[calc(100%-24px)] max-w-[646px] gap-0 rounded-[34px] border-0 bg-white p-0 ${FONTE} text-[#171721] shadow-none outline-none ring-0 sm:max-w-[646px]`}
                onInteractOutside={(event) => {
                    if (saving) event.preventDefault();
                }}
                onEscapeKeyDown={(event) => {
                    if (saving) event.preventDefault();
                }}
            >
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="relative px-6 pb-7 pt-9 sm:px-[50px] sm:pb-[50px] sm:pt-[38px]"
                >
                    <button
                        type="button"
                        onClick={closeDialog}
                        disabled={saving}
                        aria-label="Fechar formulário"
                        className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                    >
                        <CircleX
                            className="h-[30px] w-[30px]"
                            strokeWidth={2.4}
                        />
                    </button>

                    <DialogHeader className="mb-[39px] gap-0 pr-9 text-left">
                        <DialogTitle className={`${FONTE} text-[27px] font-bold leading-tight tracking-[-0.7px] text-[#080b59] sm:text-[32px]`}>
                            Alterar sala
                        </DialogTitle>

                        <DialogDescription className={`mt-2 ${FONTE} text-[16px] leading-5 text-[#171721]`}>
                            WEG - Salas
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-[18px]">
                        <div className="space-y-[7px]">
                            <label
                                htmlFor="room-edit-select"
                                className={`block ${FONTE} text-[16px] font-semibold leading-5 text-[#171721]`}
                            >
                                Sala
                            </label>

                            <select
                                id="room-edit-select"
                                value={roomId}
                                disabled={saving || loading}
                                onChange={(event) => {
                                    setRoomId(event.target.value);
                                    setErroGeral(null);
                                }}
                                className={`h-[55px] w-full cursor-pointer appearance-none rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] pr-12 ${FONTE} text-[16px] text-[#171721] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:cursor-not-allowed disabled:opacity-60`}
                                style={{
                                    backgroundImage:
                                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%230b0b0b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                                    backgroundPosition: "right 22px center",
                                    backgroundRepeat: "no-repeat",
                                }}
                            >
                                <option value="" disabled>
                                    {loading ? "Carregando salas..." : "Selecione"}
                                </option>

                                {(rooms ?? []).map((room) => (
                                    <option key={room.id} value={room.id}>
                                        {room.location} ({room.capacity} pessoas)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-[7px]">
                            <p id="status-rotulo" className={`${FONTE} text-[16px] font-semibold leading-5 text-[#171721]`}>
                                Status
                            </p>

                            <div role="group" aria-labelledby="status-rotulo" className="grid grid-cols-2 gap-3 sm:gap-[23px]">
                                {STATUS.map((o) => {
                                    const ativo = disponivel === o.valor;
                                    return (
                                        <button
                                            key={o.rotulo}
                                            type="button"
                                            aria-pressed={ativo}
                                            disabled={saving}
                                            onClick={() => escolherStatus(o.valor)}
                                            className={cn(
                                                `flex h-[55px] cursor-pointer items-center justify-center gap-2 rounded-[13px] ${FONTE} text-[16px] font-bold transition disabled:cursor-not-allowed`,
                                                o.classe,
                                                ativo ? "ring-4 ring-[#0b0b5e]/50" : disponivel !== null && "opacity-50",
                                            )}
                                        >
                                            {ativo && <Check className="size-5" />}
                                            {o.rotulo}
                                        </button>
                                    );
                                })}
                            </div>

                            {erroStatus && <p role="alert" className="text-sm text-red-600">{erroStatus}</p>}
                        </div>

                        <div className="flex min-h-[59px] items-center gap-3 rounded-[15px] bg-[#e8eef9] px-[17px] py-[12px] text-[#18314b]">
                            <Info className="mt-[1px] h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />

                            <p className={`${FONTE} text-[14px] leading-[18px]`}>
                                {disponivel === true
                                    ? "O usuário volta a poder reservar esta sala"
                                    : "O usuário perde o acesso de reservar esta sala"}
                            </p>
                        </div>

                        {erroGeral && (
                            <p role="alert" className="rounded-[15px] bg-red-50 px-[17px] py-[12px] text-sm text-red-800">
                                {erroGeral}
                            </p>
                        )}
                    </div>

                    <div className="mt-5 flex flex-col-reverse gap-3 sm:mt-[19px] sm:flex-row sm:gap-[23px]">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={closeDialog}
                            className={`h-[55px] flex-1 cursor-pointer rounded-[13px] border border-[#272477] bg-white ${FONTE} text-[18px] font-semibold text-[#080b59] shadow-none hover:bg-[#f7f7fb] hover:text-[#080b59]`}
                        >
                            Cancelar
                        </Button>

                        <Button
                            type="submit"
                            disabled={saving || !roomId}
                            className={`h-[55px] flex-1 cursor-pointer rounded-[13px] bg-[#073780] ${FONTE} text-[17px] font-semibold text-white shadow-none hover:bg-[#052b66]`}
                        >
                            {saving ? "Salvando..." : "Salvar alterações"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
