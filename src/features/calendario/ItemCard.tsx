import {BotaoPainelReserva} from "@/components/BotaoPainelReserva";
import {DeviceRole} from "@/lib/auth/device.permission";

type Props = {
    nome: string;
    role: DeviceRole;
    tipo: "sala" | "dispositivo";
    gerenciarTablets?: boolean;
};

export function ItemCard({ nome, role, tipo, gerenciarTablets = false }: Props) {
    return (
        <div className="rounded-lg bg-[#0D273E] p-4 text-white">
            <p className="font-semibold">{nome}</p>

            <BotaoPainelReserva texto="Nova Reserva" tipo={tipo} funcao="reservar" role={role} className="mt-3 w-full cursor-pointer rounded-md bg-white py-1.5 font-semibold text-[#00004D]" />

            {gerenciarTablets && (
                <div className="mt-3 space-y-2">
                    <BotaoPainelReserva texto="Cadastrar tablets" tipo={tipo} funcao="cadastrar" role={role} className="w-full cursor-pointer rounded-md border border-white bg-[#003078] py-1.5 text-sm font-semibold" />

                    <div className="grid grid-cols-2 gap-2">
                        <BotaoPainelReserva texto="Editar tablets" tipo={tipo} funcao="editar" role={role} className="cursor-pointer rounded-md border border-white py-1.5 text-sm font-semibold" />

                        <BotaoPainelReserva texto="Remover tablets" tipo={tipo} funcao="remover" role={role} className="cursor-pointer rounded-md border border-white py-1.5 text-sm font-semibold" />
                    </div>
                </div>
            )}
        </div>
    );
}