"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { CATEGORIAS, type Categoria } from "./dados";

interface HeroAjudaProps {
    categoriaSelecionada: Categoria | "todas";
    onCategoria: (c: Categoria | "todas") => void;
}

export function HeroAjuda({ categoriaSelecionada, onCategoria }: HeroAjudaProps) {
    function rolarParaPerguntas() {
        document.getElementById("perguntas")?.scrollIntoView({ behavior: "smooth" });
    }

    return (
        <section className="flex min-h-[calc(100vh-56px)] flex-col items-center justify-center gap-8 text-center">
            <div className="flex flex-col items-center gap-4">
                <span className="text-sm font-bold tracking-[0.25em] text-[#0B4FB3] uppercase">
                    Central de Ajuda
                </span>
                <h1 className="text-4xl leading-tight font-black text-[#0b1a5c] sm:text-5xl md:text-6xl lg:text-7xl">
                    Perguntas
                    <br />
                    Frequentes
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-[#6b7280]">
                    Tudo sobre reservas de salas e dispositivos, aprovações
                    <br className="hidden sm:block" />
                    e acesso à sua conta.
                </p>
            </div>

            {/* Filtros de categoria */}
            <div className="flex flex-wrap justify-center gap-3">
                {CATEGORIAS.map((cat) => (
                    <button
                        key={cat.valor}
                        onClick={() => onCategoria(cat.valor)}
                        className={cn(
                            "cursor-pointer rounded-full border px-5 py-2 text-sm font-medium transition-colors",
                            categoriaSelecionada === cat.valor
                                ? "border-[#0b1a5c] bg-[#0b1a5c] text-white"
                                : "border-[#d1d5db] bg-white text-[#003078] hover:border-[#9ca3af] hover:bg-[#f9fafb]"
                        )}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Scroll indicator */}
            <button
                onClick={rolarParaPerguntas}
                className="mt-8 flex cursor-pointer flex-col items-center gap-1 text-sm text-[#9ca3af] transition-colors hover:text-[#6b7280]"
            >
                Role para ver as perguntas
                <ChevronDown size={18} />
            </button>
        </section>
    );
}
