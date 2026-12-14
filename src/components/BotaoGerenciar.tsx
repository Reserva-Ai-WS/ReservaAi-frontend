import { cn } from "@/lib/utils";
import { BotaoPainelReserva } from "@/components/BotaoPainelReserva";

export const TEMAS_GERENCIAR = {
    claro: {
        principal: "bg-[#003078] py-2 text-white hover:bg-[#052b66] hover:shadow-md",
        secundario: "border border-[#003078] py-2 text-[#003078] hover:bg-[#003078]/10",
    },
    escuro: {
        principal: "border border-white bg-[#003078] py-1.5 hover:bg-[#052b66]",
        secundario: "border border-white py-1.5 hover:bg-white/15",
    },
} as const;

type BotaoGerenciarProps = {
    tipo: "sala" | "dispositivo";
    role: string;
    textos: { cadastrar: string; editar: string; remover: string };
    tema?: keyof typeof TEMAS_GERENCIAR;
    className?: string;
};

const BASE = "cursor-pointer rounded-md text-sm font-semibold transition-colors";

export function BotaoGerenciar({ tipo, role, textos, tema = "claro", className }: BotaoGerenciarProps) {
    const estilo = TEMAS_GERENCIAR[tema];

    return (
        <div className={cn("space-y-2", className)}>
            <BotaoPainelReserva texto={textos.cadastrar} tipo={tipo} role={role} funcao="cadastrar" className={cn(BASE, "w-full", estilo.principal)} />

            <div className="grid grid-cols-2 gap-2">
                <BotaoPainelReserva texto={textos.editar} tipo={tipo} role={role} funcao="editar" className={cn(BASE, estilo.secundario)} />
                <BotaoPainelReserva texto={textos.remover} tipo={tipo} role={role} funcao="remover" className={cn(BASE, estilo.secundario)} />
            </div>
        </div>
    );
}
