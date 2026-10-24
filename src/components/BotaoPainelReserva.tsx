"use client";

import {useState} from "react";
import {DeviceRole} from "@/lib/auth/device.permission";
import {CadastroDispositivoDialog} from "@/features/dispositivos/CadastroDispositivoDialog";
import {RemoverDispositivosDialog} from "@/features/dispositivos/RemoverDispositivoDialog";
import {CadastroSalaDialog, RoomFormDialog} from "@/features/rooms/CadastroSalaDialog";

type Props = {
    texto: string;
    tipo: "sala" | "dispositivo";
    funcao: "reservar" | "cadastrar" | "editar" | "remover";
    role: DeviceRole;
    className: string;
};

export function BotaoPainelReserva({texto, tipo, role, funcao, className}: Props) {
    const [aberta, setAberta] = useState(false);

    if (tipo === "dispositivo") {
        if(funcao === "reservar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>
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
                        role={role}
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
                        role={role}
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
                </>
            );
        } else if(funcao === "cadastrar") {
            return (
                <>
                    <button onClick={() => setAberta(true)} className={className}>
                        {texto}
                    </button>

                    <CadastroSalaDialog open={aberta} onOpenChange={setAberta} role={role} />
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
                </>
            );
        }
    }
}