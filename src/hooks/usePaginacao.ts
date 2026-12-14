"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const CONSULTA_CELULAR = "(max-width: 767.98px)";
export const PASSO_MOSTRAR_MAIS = 10;

function assinarTela(aoMudar: () => void) {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
    const consulta = window.matchMedia(CONSULTA_CELULAR);
    consulta.addEventListener("change", aoMudar);
    return () => consulta.removeEventListener("change", aoMudar);
}

function ehCelular() {
    return typeof window !== "undefined" && typeof window.matchMedia === "function"
        && window.matchMedia(CONSULTA_CELULAR).matches;
}

export function useCelular() {
    return useSyncExternalStore(assinarTela, ehCelular, () => false);
}

export function usePaginacao<T>(lista: T[], ativo: boolean, { minimo = 1, inicial = 6 } = {}) {
    const celular = useCelular();
    const listaRef = useRef<HTMLUListElement>(null);
    const [porPagina, setPorPagina] = useState(inicial);
    const [inicio, setInicio] = useState(0);
    const [quantidade, setQuantidade] = useState(PASSO_MOSTRAR_MAIS);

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
        if (!ativo || celular || !listaRef.current) return;
        medir();
        const obs = new ResizeObserver(medir);
        obs.observe(listaRef.current);
        return () => obs.disconnect();
    }, [ativo, celular, medir]);

    const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina));
    const pagina = Math.min(Math.floor(inicio / porPagina) + 1, totalPaginas);

    const itens = useMemo(
        () => celular
            ? lista.slice(0, quantidade)
            : lista.slice((pagina - 1) * porPagina, pagina * porPagina),
        [celular, lista, quantidade, pagina, porPagina],
    );

    const irParaPagina = useCallback(
        (p: number) => setInicio((p - 1) * porPagina),
        [porPagina],
    );
    const voltarAoInicio = useCallback(() => {
        setInicio(0);
        setQuantidade(PASSO_MOSTRAR_MAIS);
    }, []);
    const mostrarMais = useCallback(() => setQuantidade((q) => q + PASSO_MOSTRAR_MAIS), []);

    return {
        listaRef,
        itens,
        celular,
        paginacao: {
            pagina,
            porPagina,
            total: lista.length,
            onChange: irParaPagina,
        },
        maisItens: {
            mostrando: Math.min(quantidade, lista.length),
            total: lista.length,
            onMostrarMais: mostrarMais,
        },
        voltarAoInicio,
    };
}
