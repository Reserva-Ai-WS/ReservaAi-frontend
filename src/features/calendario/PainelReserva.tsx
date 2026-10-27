import { ItemCard } from "./ItemCard";
import { cn } from "@/lib/utils";
import {BotaoPainelReserva} from "@/components/BotaoPainelReserva";

const TEXTOS = {
    sala: { cadastrar: "Cadastrar nova sala", editar: "Editar sala", remover: "Remover sala" },
    dispositivo: { cadastrar: "Cadastrar novo dispositivo", editar: "Editar dispositivo", remover: "Remover dispositivo" },
};

type Props = {
    titulo: string;
    tipo: "sala" | "dispositivo";
    itens: { id: string | number; nome: string }[];
    gerenciarCatalogo?: boolean;
    gerenciarTablets?: boolean;
    role: string;
    className?: string;
};

export function PainelReserva({ titulo, tipo, itens, gerenciarCatalogo = false, gerenciarTablets = false, role, className }: Props) {
    const textos = TEXTOS[tipo];

    return (
        <section className={cn("flex flex-col rounded-2xl border border-[#00004D]/50 p-5", className)}>
            <h2 className="shrink-0 border-b border-[#00004D]/50 pb-3 text-2xl font-bold text-[#00004D]">{titulo}</h2>

            <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto rounded-lg">
                {itens.length === 0 && (
                    <p className="py-6 text-center text-sm text-[#00004D]/70">
                        {tipo === "sala" ? "Nenhuma sala cadastrada." : "Nenhum dispositivo cadastrado."}
                    </p>
                )}

                {itens.map((item) => (
                    <ItemCard
                        key={item.id}
                        id={item.id}
                        salas={tipo === "sala" ? itens : undefined}
                        nome={item.nome}
                        role={role}
                        tipo={tipo}
                        gerenciarTablets={gerenciarTablets && item.nome === "Tablet"}
                    />
                ))}
            </div>

            {gerenciarCatalogo && (
                <div className="mt-4 shrink-0 space-y-2">
                    <BotaoPainelReserva texto={textos.cadastrar} tipo={tipo} role={role} funcao="cadastrar" className="w-full cursor-pointer rounded-md bg-[#003078] py-2 text-sm font-semibold text-white"/>

                    <div className="grid grid-cols-2 gap-2">
                        <BotaoPainelReserva texto={textos.editar} tipo={tipo} role={role} funcao="editar" className="cursor-pointer rounded-md border border-[#003078] py-2 text-sm font-semibold text-[#003078]"/>
                        <BotaoPainelReserva texto={textos.remover} tipo={tipo} role={role} funcao="remover" className="cursor-pointer rounded-md border border-[#003078] py-2 text-sm font-semibold text-[#003078]"/>
                    </div>
                </div>
            )}
        </section>
    );
}