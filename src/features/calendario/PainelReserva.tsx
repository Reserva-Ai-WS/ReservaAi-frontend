import { SCROLL } from "@/lib/scrollbar";
import { ItemCard } from "./ItemCard";
import { cn } from "@/lib/utils";
import { BotaoGerenciar } from "@/components/BotaoGerenciar";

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

            <div className={`mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto rounded-lg ${SCROLL}`}>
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
                <BotaoGerenciar tipo={tipo} role={role} textos={textos} className="mt-4 shrink-0" />
            )}
        </section>
    );
}