import { ItemCard } from "./ItemCard";
import { cn } from "@/lib/utils";


const TEXTOS = {
    sala: { cadastrar: "Cadastrar nova sala", editar: "Editar sala", remover: "Remover sala" },
    dispositivo: { cadastrar: "Cadastrar novo dispositivo", editar: "Editar dispositivo", remover: "Remover dispositivo" },
};

type Props = {
    titulo: string;
    tipo: "sala" | "dispositivo";
    itens: { id: number; nome: string }[];
    gerenciarCatalogo?: boolean;
    gerenciarTablets?: boolean;
    className?: string;
};

export function PainelReserva({ titulo, tipo, itens, gerenciarCatalogo = false, gerenciarTablets = false, className }: Props) {
    const textos = TEXTOS[tipo];

    return (
        <section className={cn("rounded-2xl border border-[#00004D] p-5", className)}>
            <h2 className="border-b border-[#00004D] pb-3 text-2xl font-bold text-[#00004D]">{titulo}</h2>

            <div className="mt-4 space-y-3">
                {itens.map((item) => (
                    <ItemCard
                        key={item.id}
                        nome={item.nome}
                        gerenciarTablets={gerenciarTablets && item.nome === "Tablet"}
                    />
                ))}
            </div>

            {gerenciarCatalogo && (
                <div className="mt-4 space-y-2">
                    <button className="w-full cursor-pointer rounded-md bg-[#003078] py-2 text-sm font-semibold text-white">
                        {textos.cadastrar}
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                        <button className="cursor-pointer rounded-md border border-[#003078] py-2 text-sm font-semibold text-[#003078]">
                            {textos.editar}
                        </button>
                        <button className="cursor-pointer rounded-md border border-[#003078] py-2 text-sm font-semibold text-[#003078]">
                            {textos.remover}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}