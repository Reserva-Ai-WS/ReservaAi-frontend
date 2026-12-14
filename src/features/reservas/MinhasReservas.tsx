"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Paginacao } from "@/components/Paginacao";
import { MostrarMais } from "@/components/MostrarMais";
import { usePaginacao } from "@/hooks/usePaginacao";
import { useRouter } from "next/navigation";
import { CalendarDays, CalendarX, Laptop, Users, DoorOpen } from "lucide-react";
import { CancelarReservaDialog } from "./CancelarReserva";
import { DetalhesDialog } from "./ReservaDialogs";
import { StatusBadge } from "./StatusBadge";
import type { Reserva } from "./types";
import { ehSala, filtrar, formatarDataHora, podeCancelar, rotuloTipo, type Aba, type Periodo } from "./utils";
import { Botao } from "@/components/base/Botao";
import { Selo } from "@/components/base/Selo";
import { CampoBusca } from "@/components/form/CampoBusca";
import { IconeRecurso } from "@/components/card/IconeRecurso";
import { GrupoAlternancia, type OpcaoAlternancia } from "@/components/form/GrupoAlternancia";
import { CabecalhoPagina } from "@/components/pagina/CabecalhoPagina";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { TabelaLista, LinhaTabela } from "@/components/pagina/TabelaLista";
import { FiltroSelect, type OpcaoFiltro } from "@/components/form/FiltroSelect";

const ABAS: OpcaoAlternancia<Aba>[] = [
    { valor: "TODAS", rotulo: "Todas", icone: CalendarDays },
    { valor: "SALAS", rotulo: "Salas", icone: DoorOpen },
    { valor: "DISPOSITIVOS", rotulo: "Dispositivos", icone: Laptop },
];

const PERIODOS: OpcaoFiltro<Periodo>[] = [
    { valor: "TODOS", rotulo: "Período" },
    { valor: "HOJE", rotulo: "Hoje" },
    { valor: "7DIAS", rotulo: "Próximos 7 dias" },
    { valor: "MES", rotulo: "Este mês" },
];

const COLUNAS = ["Reserva", "Tipo", "Item", "Quantidade", "Período", "Status", ""];

const GRID = "md:grid md:grid-cols-[2fr_1.2fr_1.4fr_1fr_1.6fr_1fr_10.5rem] md:items-center md:gap-4";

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

    const visiveis = useMemo(() => filtrar(reservas, { aba, busca, periodo }), [reservas, aba, busca, periodo]);
    const { listaRef, itens, celular, paginacao, maisItens, voltarAoInicio } = usePaginacao(visiveis, !erro && visiveis.length > 0);

    return (
        <section className="flex min-h-0 flex-col md:h-full">
            <CabecalhoPagina
                titulo="Minhas Reservas"
                descricao="Acompanhe todas as suas reservas de salas e dispositivos."
            />

            <div className="mt-6 flex shrink-0 flex-wrap items-center justify-between gap-3">
                <GrupoAlternancia
                    rotulo="Filtrar por tipo"
                    tamanho="compacto"
                    opcoes={ABAS}
                    valor={aba}
                    onChange={(valor) => { setAba(valor); voltarAoInicio(); }}
                />

                <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                    <CampoBusca
                        rotulo="Pesquisar reservas"
                        placeholder="Pesquisar por nome, tipo ou status..."
                        value={busca}
                        onChange={(e) => { setBusca(e.target.value); voltarAoInicio(); }}
                        classeContainer="w-full sm:w-72"
                        className="h-9"
                    />

                    <FiltroSelect
                        rotulo="Filtrar por período"
                        icone={CalendarDays}
                        opcoes={PERIODOS}
                        valor={periodo}
                        onChange={(valor) => { setPeriodo(valor); voltarAoInicio(); }}
                    />
                </div>
            </div>

            <TabelaLista
                colunas={COLUNAS}
                grade={GRID}
                erro={erro}
                listaRef={listaRef}
                className="mt-4"
                vazio={
                    reservas.length === 0 ? (
                        <EstadoVazio
                            icone={CalendarX}
                            titulo="Você ainda não tem reservas"
                            descricao="Quando você solicitar uma sala ou um dispositivo, a reserva aparece aqui."
                            className="py-16"
                            acao={
                                <Link href="/" className="text-sm font-medium text-[#0b3a78] underline underline-offset-4">
                                    Ver calendário de reservas
                                </Link>
                            }
                        />
                    ) : visiveis.length === 0 ? (
                        <EstadoVazio descricao="Nenhuma reserva encontrada com esses filtros." />
                    ) : null
                }
            >
                {itens.map((r) => {
                    const sala = ehSala(r);
                    return (
                        <LinhaTabela key={r.id} grade={GRID} onClick={() => setDetalhe(r)}>
                            <div className="flex items-center gap-3">
                                <IconeRecurso tipo={r.tipo} variante="claro" tamanho="pequeno" />
                                <div className="min-w-0">
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setDetalhe(r); }}
                                        className="block max-w-full cursor-pointer truncate text-left font-semibold hover:underline"
                                    >
                                        {r.nome}
                                    </button>
                                    <p className="text-xs text-slate-600">Reserva de {sala ? "sala" : "dispositivo"}</p>
                                </div>
                            </div>

                            <Celula rotulo="Tipo">
                                <Selo cor={sala ? "violeta" : "azul"}>
                                    {sala ? <Users className="size-3.5" /> : <Laptop className="size-3.5" />}
                                    {rotuloTipo(r)}
                                </Selo>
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
                                    <Botao
                                        tamanho="compacto"
                                        onClick={(e) => { e.stopPropagation(); setCancelar(r); }}
                                        className="h-9 w-full whitespace-nowrap px-3"
                                    >
                                        Cancelar Reserva
                                    </Botao>
                                ) : (
                                    <span className="block text-center text-sm text-slate-400">—</span>
                                )}
                            </div>
                        </LinhaTabela>
                    );
                })}
            </TabelaLista>

            {!erro && (celular
                ? <MostrarMais {...maisItens} unidade={["reserva", "reservas"]} />
                : <Paginacao {...paginacao} unidade={["reserva", "reservas"]} />)}

            <DetalhesDialog reserva={detalhe} onClose={() => setDetalhe(null)} />
            <CancelarReservaDialog
                reserva={cancelar}
                onClose={() => setCancelar(null)}
                onCancelada={() => { setCancelar(null); router.refresh(); }}
            />
        </section>
    );
}