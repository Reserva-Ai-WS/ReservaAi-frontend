import {BotaoPainelReserva} from "@/components/BotaoPainelReserva";
import {BotaoGerenciar} from "@/components/BotaoGerenciar";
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

            <BotaoPainelReserva texto="Nova Reserva" tipo={tipo} funcao="reservar" role={role} itemId={id} itemNome={nome} salas={salas} className="mt-3 w-full cursor-pointer rounded-md bg-white py-1.5 font-semibold text-[#00004D] transition-colors hover:bg-[#e8eaf6]" />

            {gerenciarTablets && (
                <BotaoGerenciar
                    tipo={tipo}
                    role={role}
                    tema="escuro"
                    textos={{ cadastrar: "Cadastrar tablets", editar: "Editar tablets", remover: "Remover tablets" }}
                    className="mt-3"
                />
            )}
        </div>
    );
}