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

    const atualizarSalas = () => router.refresh();
    const modal = { open: aberta, onOpenChange: setAberta };
    const perfil = role as DeviceRole;

    const MODAIS = {
        dispositivo: {
            reservar: () => <ModalNovaReservaDispositivo {...modal} tipoInicial={tipoDoNome(itemNome)} />,
            cadastrar: () => <CadastroDispositivoDialog {...modal} role={perfil} />,
            editar: () => <EditarDispositivosDialog {...modal} role={perfil} />,
            remover: () => <RemoverDispositivosDialog {...modal} role={perfil} />,
        },
        sala: {
            reservar: () => <ModalNovaReservaSala {...modal} salas={salas ?? []} salaInicialId={itemId} />,
            cadastrar: () => <CadastroSalaDialog {...modal} onCreated={atualizarSalas} role={perfil} />,
            editar: () => <ModalAlterarSala {...modal} role={role} />,
            remover: () => <RemoverSalaDialog {...modal} onRemoved={atualizarSalas} role={perfil} />,
        },
    };

    return (
        <>
            <button type="button" onClick={() => setAberta(true)} className={className}>
                {texto}
            </button>

            {MODAIS[tipo][funcao]()}
        </>
    );
}
