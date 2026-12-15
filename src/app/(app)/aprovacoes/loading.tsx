import { Carregando, Esqueleto, EsqueletoCabecalho } from "@/components/base/Esqueleto";

function EsqueletoColuna() {
    return (
        <div className="rounded-[28px] border border-slate-200 bg-[#F6F6F8] p-5 sm:p-6">
            <Esqueleto className="h-6 w-40" />
            <div className="mt-4 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <Esqueleto className="size-10 shrink-0 rounded-lg" />
                            <div className="flex-1 space-y-2">
                                <Esqueleto className="h-4 w-1/2" />
                                <Esqueleto className="h-3 w-1/3" />
                            </div>
                        </div>
                        <Esqueleto className="h-3 w-2/3" />
                        <div className="flex justify-end gap-2">
                            <Esqueleto className="h-9 w-24 rounded-xl" />
                            <Esqueleto className="h-9 w-24 rounded-xl" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function CarregandoAprovacoes() {
    return (
        <Carregando className="flex flex-col gap-6">
            <EsqueletoCabecalho />
            <div className="grid gap-6 lg:grid-cols-2">
                <EsqueletoColuna />
                <EsqueletoColuna />
            </div>
        </Carregando>
    );
}
