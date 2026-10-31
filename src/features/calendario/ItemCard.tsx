import {BotaoPainelReserva} from "@/components/BotaoPainelReserva";
import type {SalaOpcao} from "@/features/reservas/novaReserva";

type Props = {
    id?: string | number;
    nome: string;
    role: string;
    tipo: "sala" | "dispositivo";
    gerenciarTablets?: boolean;
    salas?: SalaOpcao[];
};

export function ItemCard({ id, nome, role, tipo, gerenciarTablets = false, salas }: Props) {
    return (
        <div className="rounded-lg bg-[#0D273E] p-4 text-white">
            <p className="font-semibold">{nome}</p>

            <BotaoPainelReserva texto="Nova Reserva" tipo={tipo} funcao="reservar" role={role} itemId={id} itemNome={nome} salas={salas} className="mt-3 w-full cursor-pointer rounded-md bg-white py-1.5 font-semibold text-[#00004D]" />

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