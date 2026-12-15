"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Estado = "parada" | "carregando" | "concluindo";

export function BarraNavegacao() {
    const pathname = usePathname();
    const [estado, setEstado] = useState<Estado>("parada");
    const [rota, setRota] = useState(pathname);

    if (rota !== pathname) {
        setRota(pathname);
        if (estado === "carregando") setEstado("concluindo");
    }

    useEffect(() => {
        const aoClicar = (evento: MouseEvent) => {
            if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
            const link = (evento.target as Element | null)?.closest?.("a");
            if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

            const destino = new URL(link.href, window.location.href);
            if (destino.origin !== window.location.origin || destino.pathname === window.location.pathname) return;

            setEstado("carregando");
        };

        document.addEventListener("click", aoClicar, true);
        return () => document.removeEventListener("click", aoClicar, true);
    }, []);

    useEffect(() => {
        if (estado !== "concluindo") return;
        const tempo = setTimeout(() => setEstado("parada"), 500);
        return () => clearTimeout(tempo);
    }, [estado]);

    return <div aria-hidden="true" data-testid="barra-navegacao" data-estado={estado} className="barra-navegacao" />;
}
