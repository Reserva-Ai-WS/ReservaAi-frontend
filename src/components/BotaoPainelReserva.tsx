"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {DeviceRole} from "@/lib/auth/device.permission";
import {CadastroDispositivoDialog} from "@/features/dispositivos/CadastroDispositivoDialog";
import {RemoverDispositivosDialog} from "@/features/dispositivos/RemoverDispositivoDialog";
import {CadastroSalaDialog} from "@/features/salas/CadastroSalaDialog";
import {RemoverSalaDialog} from "@/features/salas/RemoverSalaDialog";
import {ModalNovaReservaSala} from "@/features/reservas/ModalNovaReservaSala";
import type {SalaOpcao} from "@/features/reservas/novaReserva";
import {ModalNovaReservaDispositivo} from "@/features/reservas/ModalNovaReservaDispositivo";
import {tipoDoNome} from "@/features/reservas/novaReservaDispositivo";

type Props = {
    texto: string;
    tipo: "sala" | "dispositivo";
    funcao: "reservar" | "cadastrar" | "editar" | "remover";
    role: string;
    className: string;
    itemId?: string | number;
    salas?: SalaOpcao[];
};

export function BotaoPainelReserva({texto, tipo, role, funcao, className, itemId, salas}: Props) {
    const [aberta, setAberta] = useState(false);
    const router = useRouter();

    const atualizarSalas = () => router.refresh();

    if (tipo === "dispositivo") {
        if(funcao === "reservar") {
            let itemNome;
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

                    {/*<EditarDispositivosDialog*/}
                    {/*    open={aberta}*/}
                    {/*    onOpenChange={setAberta}*/}
                    {/*    role={role}*/}
                    {/*/>*/}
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

                    <CadastroSalaDialog open={aberta} onOpenChange={setAberta} onCreated={atualizarSalas} role={role as DeviceRole} />
                </>
            );
        } else if (funcao === "editar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>
                </>
            );
        } else if (funcao === "remover") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <RemoverSalaDialog open={aberta} onOpenChange={setAberta} onRemoved={atualizarSalas} role={role as DeviceRole} />
                </>
            );
        }
    }
}