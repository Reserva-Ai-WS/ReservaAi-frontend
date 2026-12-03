"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

export function usePaginacao<T>(lista: T[], ativo: boolean, { minimo = 1, inicial = 6 } = {}) {
    const listaRef = useRef<HTMLUListElement>(null);
    const [porPagina, setPorPagina] = useState(inicial);
    const [inicio, setInicio] = useState(0);

    const medir = useCallback(() => {
        const ul = listaRef.current;
        const primeiro = ul?.firstElementChild as HTMLElement | null;
        if (!ul || !primeiro) return;

        const css = getComputedStyle(ul);
        const padding = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
        const gap = parseFloat(css.rowGap) || 0;
        const n = Math.floor((ul.clientHeight - padding + gap) / (primeiro.offsetHeight + gap));
        setPorPagina(Math.max(minimo, n));
    }, [minimo]);

    useLayoutEffect(() => {
        if (!ativo || !listaRef.current) return;
        medir();
        const obs = new ResizeObserver(medir);
        obs.observe(listaRef.current);
        return () => obs.disconnect();
    }, [ativo, medir]);

    const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina));
    const pagina = Math.min(Math.floor(inicio / porPagina) + 1, totalPaginas);

    const itens = useMemo(
        () => lista.slice((pagina - 1) * porPagina, pagina * porPagina),
        [lista, pagina, porPagina],
    );

    const irParaPagina = useCallback(
        (p: number) => setInicio((p - 1) * porPagina),
        [porPagina],
    );
    const voltarAoInicio = useCallback(() => setInicio(0), []);

    return {
        listaRef,
        itens,
        paginacao: {
            pagina,
            porPagina,
            total: lista.length,
            onChange: irParaPagina,
        },
        voltarAoInicio,
    };
}