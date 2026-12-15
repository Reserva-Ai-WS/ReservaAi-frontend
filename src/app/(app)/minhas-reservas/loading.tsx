import { Carregando, Esqueleto, EsqueletoCabecalho, EsqueletoLinhas } from "@/components/base/Esqueleto";

export default function CarregandoMinhasReservas() {
    return (
        <Carregando className="flex flex-col gap-6">
            <EsqueletoCabecalho />
            <div className="flex flex-wrap items-center gap-3">
                <Esqueleto className="h-9 w-64 rounded-lg" />
                <Esqueleto className="h-9 w-full rounded-lg sm:w-60" />
                <Esqueleto className="h-9 w-40 rounded-lg" />
            </div>
            <EsqueletoLinhas />
        </Carregando>
    );
}
