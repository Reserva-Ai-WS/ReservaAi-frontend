"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Paginacao } from "./Paginacao";
import { useRouter } from "next/navigation";
import {
    CalendarDays,
    CalendarX,
    Headphones,
    Laptop,
    Search,
    Tablet,
    Users,
    type LucideIcon,
    DoorOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CancelarDialog, DetalhesDialog } from "./ReservaDialogs";
import { StatusBadge } from "./StatusBadge";
import type { Reserva, TipoReserva } from "./types";
import { ehSala, filtrar, formatarDataHora, podeCancelar, rotuloTipo, type Aba, type Periodo } from "./utils";

const ICONE: Record<TipoReserva, LucideIcon> = { SALA: Users, TABLET: Tablet, NOTEBOOK: Laptop, HEADPHONE: Headphones };

const ABAS: { id: Aba; label: string; Icone: LucideIcon }[] = [
    { id: "TODAS", label: "Todas", Icone: CalendarDays },
    { id: "SALAS", label: "Salas", Icone: DoorOpen },
    { id: "DISPOSITIVOS", label: "Dispositivos", Icone: Laptop },
];

const PERIODOS: { id: Periodo; label: string }[] = [
    { id: "TODOS", label: "Período" },
    { id: "HOJE", label: "Hoje" },
    { id: "7DIAS", label: "Próximos 7 dias" },
    { id: "MES", label: "Este mês" },
];

const POR_PAGINA = 6;
const GRID = "md:grid md:grid-cols-[2fr_1.2fr_1.4fr_1fr_1.6fr_1fr_9rem] md:items-center md:gap-4";

function Celula({ rotulo, children }: { rotulo: string; children: ReactNode }) {
    return (
        <div className="mt-2 flex items-start gap-2 text-sm md:mt-0 md:block">
            <span className="w-24 shrink-0 text-xs text-[#151520] md:hidden">{rotulo}</span>
            <div>{children}</div>
        </div>
    );
}

export function MinhasReservas({ reservas, erro }: { reservas: Reserva[]; erro: string | null }) {
    const router = useRouter();
    const [aba, setAba] = useState<Aba>("TODAS");
    const [busca, setBusca] = useState("");
    const [periodo, setPeriodo] = useState<Periodo>("TODOS");
    const [detalhe, setDetalhe] = useState<Reserva | null>(null);
    const [cancelar, setCancelar] = useState<Reserva | null>(null);
    const [pagina, setPagina] = useState(1);

    const visiveis = useMemo(() => filtrar(reservas, { aba, busca, periodo }), [reservas, aba, busca, periodo]);

    const totalPaginas = Math.max(1, Math.ceil(visiveis.length / POR_PAGINA));
    const paginaAtual = Math.min(pagina, totalPaginas);

    const pagina_ = useMemo(
        () => visiveis.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA),
        [visiveis, paginaAtual],
    );

    return (
        <section className="flex min-h-[calc(100dvh-8rem)] flex-col">
            <h1 className="text-4xl font-bold text-[#00004D]">Minhas Reservas</h1>
            <p className="mt-1 text-base text-[#151520]">Acompanhe todas as suas reservas de salas e dispositivos.</p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
                    {ABAS.map(({ id, label, Icone }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={aba === id}
                            onClick={() => { setAba(id); setPagina(1); }}
                            onChange={(e) => { setBusca(e.target.value); setPagina(1); }}
                            onChange={(e) => { setPeriodo(e.target.value as Periodo); setPagina(1); }}
                            className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-base font-medium transition-colors ${
                                aba === id
                                    ? "border-[#0b3a78] bg-[#0b3a78] text-white"
                                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                            }`}
                        >
                            <Icone className="size-4" /> {label}
                        </button>
                    ))}
                </div>

                <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                        <Input
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            placeholder="Pesquisar por nome, tipo ou status..."
                            aria-label="Pesquisar reservas"
                            className="h-9 border-slate-300 bg-white pl-9 text-sm"
                        />
                    </div>
                    <select
                        value={periodo}
                        onChange={(e) => setPeriodo(e.target.value as Periodo)}
                        aria-label="Filtrar por período"
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                        {PERIODOS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                </div>
            </div>

            <div className="mt-4 flex-1 overflow-hidden rounded-2xl border border-slate-300 bg-white">
                <div className={`hidden bg-[#f1f5fb] px-10 py-3 text-sm font-bold uppercase text-[#00004D] ${GRID}`}>
                    <span>Reserva</span><span>Tipo</span><span>Item</span><span>Quantidade</span><span>Período</span><span>Status</span><span />
                </div>

                {erro ? (
                    <p role="alert" className="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{erro}</p>
                ) : reservas.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
                        <CalendarX className="size-12 text-slate-400" />
                        <p className="text-lg font-semibold text-[#00004D]">Você ainda não tem reservas</p>
                        <p className="max-w-sm text-sm text-[#151520]">
                            Quando você solicitar uma sala ou um dispositivo, a reserva aparece aqui.
                        </p>
                        <Link href="/" className="mt-2 text-sm font-medium text-[#0b3a78] underline underline-offset-4">
                            Ver calendário de reservas
                        </Link>
                    </div>
                ) : visiveis.length === 0 ? (
                    <p className="px-4 py-12 text-center text-sm text-slate-600">
                        Nenhuma reserva encontrada com esses filtros.
                    </p>
                ) : (
                    <ul className="space-y-3 p-4">
                        {pagina_.map((r) => {
                            const Icone = ICONE[r.tipo];
                            const sala = ehSala(r);
                            return (
                                <li
                                    key={r.id}
                                    onClick={() => setDetalhe(r)}
                                    className={`cursor-pointer rounded-xl border border-slate-300 bg-white p-4 transition-colors hover:bg-slate-50 md:px-6 ${GRID}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-50 text-[#0b3a78]">
                                            <Icone className="size-5" />
                                        </span>
                                        <div className="min-w-0">
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setDetalhe(r); }}
                                                className="block max-w-full truncate text-left font-semibold hover:underline"
                                            >
                                                {r.nome}
                                            </button>
                                            <p className="text-xs text-slate-600">Reserva de {sala ? "sala" : "dispositivo"}</p>
                                        </div>
                                    </div>

                                    <Celula rotulo="Tipo">
                                        <span className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold ${
                                            sala ? "bg-violet-100 text-violet-700" : "bg-blue-100 text-blue-700"
                                        }`}>
                                            {sala ? <Users className="size-3.5" /> : <Laptop className="size-3.5" />}
                                            {rotuloTipo(r)}
                                        </span>
                                    </Celula>

                                    <Celula rotulo="Item"><span className="font-semibold">{r.item}</span></Celula>

                                    <Celula rotulo="Quantidade">
                                        {r.quantidade === null ? (
                                            <span className="text-xs">(não aplicável)</span>
                                        ) : (
                                            <><b>{r.quantidade}</b> {r.quantidade === 1 ? "unidade" : "unidades"}</>
                                        )}
                                    </Celula>

                                    <Celula rotulo="Período">
                                        <span className="text-xs leading-5">
                                            {formatarDataHora(r.inicio)}<br />até {formatarDataHora(r.fim)}
                                        </span>
                                    </Celula>

                                    <Celula rotulo="Status"><StatusBadge status={r.status} /></Celula>

                                    <div className="mt-3 md:mt-0">
                                        {podeCancelar(r) ? (
                                            <Button
                                                className="h-9 w-full bg-[#0b3a78] text-white hover:bg-[#09305f]"
                                                onClick={(e) => { e.stopPropagation(); setCancelar(r); }}
                                            >
                                                Cancelar Reserva
                                            </Button>
                                        ) : (
                                            <span className="block text-center text-sm text-slate-400">—</span>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {!erro && (
                <Paginacao
                    pagina={paginaAtual}
                    porPagina={POR_PAGINA}
                    total={visiveis.length}
                    onChange={(p) => { setPagina(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                />
            )}

            <DetalhesDialog reserva={detalhe} onClose={() => setDetalhe(null)} />
            <CancelarDialog
                reserva={cancelar}
                onClose={() => setCancelar(null)}
                onCancelada={() => { setCancelar(null); router.refresh(); }}
            />
        </section>
    );
}