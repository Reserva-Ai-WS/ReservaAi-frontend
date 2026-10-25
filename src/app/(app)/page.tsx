import { cookies } from "next/headers";
import { Calendario } from "@/features/calendario/Calendario";
import { PainelReserva } from "@/features/calendario/PainelReserva";
import { podeGerenciarCatalogo, podeGerenciarTablets } from "@/lib/auth/permissions";
import {DeviceRole} from "@/lib/auth/device.permission";

const salas = [
    { id: 1, nome: "Sala de Conectividade" },
    { id: 2, nome: "Sala de Reunião" },
];

const dispositivos = [
    { id: 1, nome: "Tablet" },
    { id: 2, nome: "Notebook" },
    { id: 3, nome: "Fone de Ouvido" },
];

export default async function CalendarioPage() {
    const role = ((await cookies()).get("role")?.value ?? "") as DeviceRole;
    const catalogo = podeGerenciarCatalogo(role);


    return (
        <div className="grid gap-6 lg:h-full lg:grid-cols-[1fr_500px]">
            <Calendario reservas={[""]} />

            <aside className="flex flex-col gap-6 lg:min-h-0">
                <PainelReserva titulo="Reserva - Sala" tipo="sala" itens={salas} gerenciarCatalogo={catalogo} role={role}/>
                <PainelReserva
                    titulo="Reserva - Dispositivo"
                    tipo="dispositivo"
                    itens={dispositivos}
                    gerenciarCatalogo={catalogo}
                    gerenciarTablets={podeGerenciarTablets(role)}
                    role={role}
                    className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
                />
            </aside>
        </div>
    );
}