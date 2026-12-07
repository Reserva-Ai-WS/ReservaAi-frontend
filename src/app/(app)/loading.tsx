export default function CarregandoPagina() {
    return (
        <div role="status" aria-live="polite" aria-busy="true" className="flex h-full flex-col gap-6">
            <span className="sr-only">Carregando a página...</span>

            <div className="space-y-2">
                <div data-testid="skeleton" className="h-8 w-64 animate-pulse rounded-md bg-slate-200" />
                <div data-testid="skeleton" className="h-4 w-96 max-w-full animate-pulse rounded-md bg-slate-100" />
            </div>

            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} data-testid="skeleton" className="h-28 animate-pulse rounded-xl bg-slate-100" />
                ))}
            </div>
        </div>
    );
}
