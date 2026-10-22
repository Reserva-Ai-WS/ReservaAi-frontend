"use client";

import React, { useState } from "react";
import { Info, X } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogClose,
} from "@/components/ui/dialog";
import { roomsApi } from "./RoomsAPI";

interface RoomFormDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}

export function RoomFormDialog({
                                   isOpen,
                                   onOpenChange,
                                   onSuccess,
                               }: RoomFormDialogProps) {
    const [roomName, setRoomName] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSave = async () => {
        const trimmedName = roomName.trim();
        if (!trimmedName) {
            setError("Por favor, informe o nome da sala.");
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            await roomsApi.create({ nome: trimmedName });
            setRoomName("");
            onOpenChange(false);
            if (onSuccess) onSuccess();
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Falha ao salvar as alterações.";
            setError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[520px] rounded-[40px] p-8 bg-white border-none shadow-2xl [&>button]:hidden font-poppins">
                <DialogClose className="absolute right-6 top-6 rounded-full p-1 border-2 border-[#00004D] text-[#00004D] hover:opacity-75 transition-opacity focus:outline-none">
                    <X className="h-5 w-5 stroke-[2.5]" />
                    <span className="sr-only">Fechar</span>
                </DialogClose>

                <DialogHeader className="text-left space-y-1 mb-6">
                    <DialogTitle className="text-[32px] font-bold text-[#00004D] leading-tight">
                        Cadastrar sala
                    </DialogTitle>
                    <DialogDescription className="text-[16px] font-semibold text-[#151520]">
                        WEG – Salas
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="space-y-2">
                        <label
                            htmlFor="room-name-input"
                            className="block text-[16px] font-semibold text-[#151520]">
                            Sala
                        </label>
                        <input
                            id="room-name-input"
                            type="text"
                            placeholder="Ex.: Sala de Conectividade"
                            value={roomName}
                            onChange={(e) => setRoomName(e.target.value)}
                            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleSave();
                                }
                            }}
                            className="w-full bg-[#F7F7FC] border border-[#151520]/30 rounded-[15px] px-4 py-3 text-[16px] font-medium text-[#151520] placeholder-[#979797] focus:outline-none focus:border-[#00004D]"/>
                    </div>

                    <div className="bg-[#E8EDF7] rounded-[15px] p-4 flex items-start gap-3">
                        <Info className="h-5 w-5 text-[#00004D] shrink-0 mt-0.5" />
                        <p className="text-[13px] font-medium text-[#151520] leading-relaxed">
                            Qualquer usuário poderá reservar essa sala caso esteja disponível
                        </p>
                    </div>

                    {error && (
                        <p className="text-xs font-semibold text-red-600 px-1">{error}</p>
                    )}

                    <div className="flex gap-4 pt-2">
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="flex-1 border-2 border-[#00004D] text-[#00004D] rounded-[15px] py-3.5 text-[16px] font-semibold hover:bg-[#E8EDF7]/40 transition-colors">
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSubmitting}
                            className="flex-1 bg-[#00004D] text-white rounded-[15px] py-3.5 text-[16px] font-semibold hover:bg-[#00004D]/90 transition-colors disabled:opacity-50">
                            {isSubmitting ? "Salvando..." : "Salvar alterações"}
                        </button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}