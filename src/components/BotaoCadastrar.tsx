"use client";

import {useState} from "react";
import {DeviceRole} from "@/lib/auth/device.permission";
import {CadastroDispositivoDialog} from "@/features/dispositivos/CadastroDispositivoDialog";

type Props = {
    texto: string;
    tipo: "sala" | "dispositivo";
    role: DeviceRole;
    className: string;
};

export function BotaoCadastrar({texto, tipo, role, className}: Props) {
    const [aberta, setAberta] = useState(false);

    if (tipo === "dispositivo") {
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