import { Carregando, Esqueleto, EsqueletoCabecalho, EsqueletoLinhas } from "@/components/base/Esqueleto";

export default function CarregandoUsuarios() {
    return (
        <Carregando className="flex flex-col gap-6">
            <EsqueletoCabecalho />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Esqueleto className="h-9 w-full rounded-lg sm:w-72" />
                <Esqueleto className="h-9 w-44 rounded-xl" />
            </div>
            <EsqueletoLinhas />
        </Carregando>
    );
}
