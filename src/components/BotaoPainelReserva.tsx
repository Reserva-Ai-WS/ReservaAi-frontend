"use client";

import {useState} from "react";
import {DeviceRole} from "@/lib/auth/device.permission";
import {CadastroDispositivoDialog} from "@/features/dispositivos/CadastroDispositivoDialog";
import {RemoverDispositivosDialog} from "@/features/dispositivos/RemoverDispositivoDialog";

type Props = {
    texto: string;
    tipo: "sala" | "dispositivo";
    funcao: "cadastrar" | "editar" | "remover";
    role: DeviceRole;
    className: string;
};

export function BotaoPainelReserva({texto, tipo, role, funcao, className}: Props) {
    const [aberta, setAberta] = useState(false);

    if (tipo === "dispositivo") {
        if(funcao === "cadastrar") {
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

                    {/*<RemoverDispositivosDialog*/}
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
        return (
            <>
                <button className="w-full cursor-pointer rounded-md bg-[#003078] py-2 text-sm font-semibold text-white">
                    {texto}
                </button>
            </>
        )
    }
}