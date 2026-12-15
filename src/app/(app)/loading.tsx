import { Carregando, Esqueleto, EsqueletoCabecalho } from "@/components/base/Esqueleto";

function EsqueletoPainel({ itens }: { itens: number }) {
    return (
        <div className="flex flex-col rounded-[28px] border border-[#00004D]/20 bg-white p-5">
            <Esqueleto className="h-7 w-48" />
            <div className="mt-3 border-b border-[#00004D]/20" />
            <div className="mt-4 space-y-3">
                {Array.from({ length: itens }).map((_, i) => (
                    <div key={i} className="space-y-3 rounded-lg bg-[#0D273E] p-4">
                        <Esqueleto escuro className="h-4 w-40" />
                        <Esqueleto escuro className="h-8 w-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function CarregandoPagina() {
    return (
        <Carregando className="grid gap-6 lg:h-full lg:grid-cols-[1fr_500px]">
            <section className="flex flex-col gap-6">
                <EsqueletoCabecalho comAcoes />
                <div className="flex flex-1 flex-col rounded-2xl border border-[#00004D]/30 p-2 sm:p-3">
                    <Esqueleto className="h-10 w-full rounded-lg" />
                    <div className="mt-2 grid flex-1 auto-rows-[minmax(3.75rem,auto)] grid-cols-7 gap-px overflow-hidden rounded-lg border border-[#e6e5f0] bg-[#e6e5f0] sm:auto-rows-fr sm:min-h-[480px]">
                        {Array.from({ length: 35 }).map((_, i) => (
                            <div key={i} className="bg-white p-1.5">
                                <Esqueleto className="h-4 w-5" />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <aside className="flex flex-col gap-6">
                <EsqueletoPainel itens={2} />
                <EsqueletoPainel itens={3} />
            </aside>
        </Carregando>
    );
}
