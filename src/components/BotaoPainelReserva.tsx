"use client";

import {useState} from "react";
import {DeviceRole} from "@/lib/auth/device.permission";
import {CadastroDispositivoDialog} from "@/features/dispositivos/CadastroDispositivoDialog";
import {RemoverDispositivosDialog} from "@/features/dispositivos/RemoverDispositivoDialog";
import {CadastroSalaDialog} from "@/features/salas/CadastroSalaDialog";
import {ModalAlterarSala} from "@/features/salas/ModalAlterarSala";
import {ModalNovaReservaSala} from "@/features/reservas/ModalNovaReservaSala";
import {ModalNovaReservaDispositivo} from "@/features/reservas/ModalNovaReservaDispositivo";
import {tipoDoNome} from "@/features/reservas/novaReservaDispositivo";
import type {SalaOpcao} from "@/features/reservas/novaReserva";
import {RemoverSalaDialog} from "@/features/salas/RemoverSalaDialog";
import {useRouter} from "next/navigation";
import {EditarDispositivosDialog} from "@/features/dispositivos/EditarDispositivosDialog";

type Props = {
    texto: string;
    tipo: "sala" | "dispositivo";
    funcao: "reservar" | "cadastrar" | "editar" | "remover";
    role: string;
    className: string;
    itemId?: string | number;
    salas?: SalaOpcao[];
    itemNome?: string;
};

export function BotaoPainelReserva({texto, tipo, role, funcao, className, itemId, salas, itemNome}: Props) {
    const [aberta, setAberta] = useState(false);
    const router = useRouter();

    // atualiza a página ao criar e deletar sala
    const atualizarSalas = () => router.refresh();

    if (tipo === "dispositivo") {
        if(funcao === "reservar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <ModalNovaReservaDispositivo
                        open={aberta}
                        onOpenChange={setAberta}
                        tipoInicial={tipoDoNome(itemNome)}
                    />
                </>
            );
        } else if(funcao === "cadastrar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <CadastroDispositivoDialog
                        open={aberta}
                        onOpenChange={setAberta}
                        role={role as DeviceRole}
                    />
                </>
            );
        } else if (funcao === "editar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <EditarDispositivosDialog
                        open={aberta}
                        onOpenChange={setAberta}
                        role={role as DeviceRole}
                    />
                </>
            );
        } else if (funcao === "remover") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <RemoverDispositivosDialog
                        open={aberta}
                        onOpenChange={setAberta}
                        role={role as DeviceRole}
                    />
                </>
            );
        }
    } else {
        if(funcao === "reservar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <ModalNovaReservaSala
                        open={aberta}
                        onOpenChange={setAberta}
                        salas={salas ?? []}
                        salaInicialId={itemId}
                    />
                </>
            );
        } else if(funcao === "cadastrar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <CadastroSalaDialog
                        open={aberta}
                        onOpenChange={setAberta}
                        onCreated={atualizarSalas}
                        role={role as DeviceRole}
                    />
                </>
            );
        } else if (funcao === "editar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <ModalAlterarSala
                        open={aberta}
                        onOpenChange={setAberta}
                        role={role}
                    />
                </>
            );
        } else if (funcao === "remover") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <RemoverSalaDialog
                        open={aberta}
                        onOpenChange={setAberta}
                        onRemoved={atualizarSalas}
                        role={role as DeviceRole}
                    />
                </>
        );
        }
    }
}