import {BotaoCadastrar} from "@/components/BotaoCadastrar";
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

            <button className="mt-3 w-full cursor-pointer rounded-md bg-white py-1.5 font-semibold text-[#00004D]">
                Nova Reserva
            </button>

            {gerenciarTablets && (
                <div className="mt-3 space-y-2">
                    <BotaoCadastrar texto="Cadastrar tablets" tipo={tipo} role={role} className="w-full cursor-pointer rounded-md border border-white bg-[#003078] py-1.5 text-sm font-semibold" />

                    <div className="grid grid-cols-2 gap-2">
                        <button className="cursor-pointer rounded-md border border-white py-1.5 text-sm font-semibold">
                            Editar tablets
                        </button>
                        <button className="cursor-pointer rounded-md border border-white py-1.5 text-sm font-semibold">
                            Remover tablets
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}