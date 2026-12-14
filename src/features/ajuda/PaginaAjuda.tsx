"use client";

import { useState } from "react";
import { HeroAjuda } from "./HeroAjuda";
import { PerguntaDestaque } from "./PerguntaDestaque";
import { PerguntaSimples } from "./PerguntaSimples";
import { MAIS_PERGUNTADAS, OUTRAS_DUVIDAS, type Categoria } from "./dados";

export function PaginaAjuda() {
    const [categoria, setCategoria] = useState<Categoria | "todas">("todas");

    const maisPerguntas =
        categoria === "todas"
            ? MAIS_PERGUNTADAS
            : MAIS_PERGUNTADAS.filter((p) => p.categoria === categoria);

    const outrasDuvidas =
        categoria === "todas"
            ? OUTRAS_DUVIDAS
            : OUTRAS_DUVIDAS.filter((p) => p.categoria === categoria);

    return (
        <div id="topo" className="-mx-4 -my-5 sm:-mx-6 lg:-mx-10 lg:-my-6">
            {/* Hero — altura cheia */}
            <div className="px-4 sm:px-6 lg:px-10">
                <HeroAjuda categoriaSelecionada={categoria} onCategoria={setCategoria} />
            </div>

            {/* Conteúdo das perguntas */}
            <div id="perguntas" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
                {/* As mais perguntadas */}
                {maisPerguntas.length > 0 && (
                    <section>
                        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
                            <h2 className="text-xl font-bold text-[#00004D]">As mais perguntadas</h2>
                            <a
                                href="#topo"
                                className="cursor-pointer text-sm text-[#9ca3af] transition-colors hover:text-[#6b7280]"
                            >
                                Comece por aqui
                            </a>
                        </div>

                        <div className="flex flex-col gap-3">
                            {maisPerguntas.map((p, i) => (
                                <PerguntaDestaque key={p.id} pergunta={p} numero={i + 1} />
                            ))}
                        </div>
                    </section>
                )}

                {/* Outras dúvidas */}
                {outrasDuvidas.length > 0 && (
                    <section className="mt-14">
                        <h2 className="mb-6 text-xl font-bold text-[#00004D]">Outras dúvidas</h2>

                        <div className="grid gap-4 md:grid-cols-2">
                            {outrasDuvidas.map((p) => (
                                <PerguntaSimples key={p.id} pergunta={p} />
                            ))}
                        </div>
                    </section>
                )}

                {/* Nenhum resultado para o filtro */}
                {maisPerguntas.length === 0 && outrasDuvidas.length === 0 && (
                    <div className="py-20 text-center text-[#9ca3af]">
                        Nenhuma pergunta encontrada para esta categoria.
                    </div>
                )}
            </div>

            {/* Footer CTA */}
            <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-6 lg:px-10">
                <div className="flex flex-col items-start gap-5 rounded-2xl bg-[#0C1C3D] px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-8">
                    <h3 className="text-xl font-semibold text-white">
                        Não encontrou o que procurava?
                    </h3>
                    <a
                        href="#topo"
                        className="cursor-pointer rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#0b1a5c] transition-colors hover:bg-[#f3f4f6]"
                    >
                        Voltar ao topo
                    </a>
                </div>
            </div>
        </div>
    );
}
