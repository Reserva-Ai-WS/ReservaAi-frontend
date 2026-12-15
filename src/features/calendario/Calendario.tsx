"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { gerarDias, nomeDoMes, chaveDia } from "@/lib/calendario";
import { ModalReservasDia, type ReservaDoDia } from "@/features/reservas/ModalReservasDia";
import { BotaoIcone } from "@/components/base/BotaoIcone";
import { CabecalhoPagina } from "@/components/pagina/CabecalhoPagina";

const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const diaCurto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" });
const nomeMes = (data: Date) => data.toLocaleDateString("pt-BR", { month: "long" });
const textoQuantidade = (total: number) => `${total} ${total === 1 ? "reserva" : "reservas"}`;

export function Calendario({ reservas = [] }: { reservas?: ReservaDoDia[] }) {
    const hoje = new Date();
    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);
    const [modalAberto, setModalAberto] = useState(false);
    const abrirDia = (data: Date) => {
        setDiaSelecionado(data);
        setModalAberto(true);
    };
    const [mes, setMes] = useState(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
    const [direcao, setDirecao] = useState<"proximo" | "anterior" | null>(null);

    const quantidadePorDia = new Map<string, number>();
    for (const r of reservas) {
        const chave = chaveDia(r.inicio);
        quantidadePorDia.set(chave, (quantidadePorDia.get(chave) ?? 0) + 1);
    }
    const chaveHoje = chaveDia(hoje);

    const mudarMes = (passo: number) => {
        setDirecao(passo > 0 ? "proximo" : "anterior");
        setMes(new Date(mes.getFullYear(), mes.getMonth() + passo, 1));
    };

    const noMesAtual = mes.getFullYear() === hoje.getFullYear() && mes.getMonth() === hoje.getMonth();
    const irParaHoje = () => {
        setDirecao(mes > hoje ? "anterior" : "proximo");
        setMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
    };

    const dias = gerarDias(mes);
    const diasComReservaNoMes = dias.filter((d) => d.getMonth() === mes.getMonth() && quantidadePorDia.has(chaveDia(d)));

    return (
        <section className="flex flex-col sm:h-[700px] lg:h-full lg:min-h-0">
            <CabecalhoPagina
                titulo="Calendário de Reservas"
                classeDescricao="mt-2 max-w-lg"
                descricao={
                    <>
                        Veja as datas disponíveis para reserva de sala e dispositivos.
                        Selecione a data, e escolha a reserva que deseja fazer.
                        Simples, prático, rápido e fácil. Qualidades do Reserva Aí.
                    </>
                }
                acoes={
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 rounded-full border border-[#00004D] px-3 py-1.5 text-sm font-semibold text-[#00004D]">
                            <BotaoIcone rotulo="Mês anterior" icone={ChevronLeft} variante="fantasma" tamanho="mini" className="rounded-full text-[#00004D] hover:bg-[#00004D]/10" onClick={() => mudarMes(-1)} />
                            <span className="min-w-28 text-center">{nomeDoMes(mes)}</span>
                            <BotaoIcone rotulo="Próximo mês" icone={ChevronRight} variante="fantasma" tamanho="mini" className="rounded-full text-[#00004D] hover:bg-[#00004D]/10" onClick={() => mudarMes(1)} />
                        </div>
                        <button
                            type="button"
                            onClick={irParaHoje}
                            disabled={noMesAtual}
                            className="h-[42px] cursor-pointer rounded-full border border-[#00004D] px-4 text-sm font-semibold text-[#00004D] transition-colors hover:bg-[#00004D]/10 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                        >
                            Hoje
                        </button>
                    </div>
                }
            />

            <div className="mt-6 flex min-h-0 flex-1 flex-col rounded-2xl border border-[#00004D]/50 p-2 sm:p-3">
                <div className="grid shrink-0 grid-cols-7 rounded-lg bg-[#e8eaf6] text-center">
                    {SEMANA.map((nome, i) => (
                        <span
                            key={nome}
                            className={cn(
                                "py-2.5 text-xs font-semibold text-[#00004D] sm:text-sm",
                                (i === 0 || i === 6) && "text-[#C0392B]"
                            )}
                        >
                            <span aria-hidden="true" className="md:hidden">{nome.slice(0, 3)}</span>
                            <span className="sr-only md:not-sr-only">{nome}</span>
                        </span>
                    ))}
                </div>

                <div
                    key={mes.getTime()}
                    className={cn(
                        "mt-2 grid flex-1 auto-rows-[minmax(3.75rem,auto)] grid-cols-7 gap-px overflow-hidden rounded-lg border border-[#c5c3dc] bg-[#c5c3dc] sm:auto-rows-fr",
                        direcao === "proximo" && "mes-entrar-direita",
                        direcao === "anterior" && "mes-entrar-esquerda"
                    )}
                >
                    {dias.map((data) => {
                        const chave = chaveDia(data);
                        const doMes = data.getMonth() === mes.getMonth();
                        const fimDeSemana = data.getDay() === 0 || data.getDay() === 6;
                        const ehHoje = doMes && chave === chaveHoje;
                        const quantidade = doMes ? quantidadePorDia.get(chave) : undefined;

                        const classes = cn(
                            "relative flex flex-col items-center bg-white p-1 text-xs font-medium transition-colors sm:items-start sm:p-1.5 sm:text-sm",
                            fimDeSemana && "bg-[#fbfbfd] text-[#C0392B]",
                            !doMes && "text-[#c5c3dc]",
                            ehHoje && "dia-hoje bg-[#eef0fa] text-[#003078]"
                        );

                        const numero = (
                            <span className={cn("flex h-6 items-center sm:h-7", ehHoje && "font-bold")}>
                                {data.getDate()}
                            </span>
                        );

                        if (!quantidade) {
                            return (
                                <div key={data.toISOString()} aria-current={ehHoje ? "date" : undefined} className={classes}>
                                    {numero}
                                </div>
                            );
                        }

                        return (
                            <button
                                key={data.toISOString()}
                                type="button"
                                aria-current={ehHoje ? "date" : undefined}
                                aria-label={`Ver reservas de ${data.getDate()} de ${nomeMes(data)}: ${textoQuantidade(quantidade)}`}
                                onClick={() => abrirDia(data)}
                                className={cn(classes, "cursor-pointer text-left", !fimDeSemana && "hover:bg-[#e8eaf6]", "focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#003078]")}
                            >
                                {numero}
                                <IndicadorReservas quantidade={quantidade} />
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="mt-4 sm:hidden">
                <h2 className="text-base font-bold text-[#00004D]">Reservas do mês</h2>
                {diasComReservaNoMes.length === 0 ? (
                    <p className="mt-2 rounded-lg border border-[#00004D]/20 px-4 py-6 text-center text-sm text-[#151520]/60">
                        Nenhuma reserva neste mês.
                    </p>
                ) : (
                    <ul className="mt-2 space-y-2">
                        {diasComReservaNoMes.map((data) => (
                            <li key={data.toISOString()}>
                                <button
                                    type="button"
                                    onClick={() => abrirDia(data)}
                                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#00004D]/30 bg-white px-4 py-3 text-left transition-colors hover:bg-[#f4f5fc]"
                                >
                                    <span className="font-semibold capitalize text-[#00004D]">{diaCurto.format(data).replace(/\./g, "")}</span>
                                    <IndicadorReservas quantidade={quantidadePorDia.get(chaveDia(data)) ?? 0} detalhado />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {diaSelecionado && (
                <ModalReservasDia
                    aberto={modalAberto}
                    onFechar={() => setModalAberto(false)}
                    dia={diaSelecionado}
                    reservas={reservas.filter((r) => chaveDia(r.inicio) === chaveDia(diaSelecionado))}
                />
            )}
        </section>
    );
}
function IndicadorReservas({ quantidade, detalhado = false }: { quantidade: number; detalhado?: boolean }) {
    return (
        <span className="mt-auto inline-flex items-center justify-center rounded-full bg-[#003078] px-2 py-0.5 text-[11px] font-semibold leading-4 text-white">
            {detalhado ? (
                textoQuantidade(quantidade)
            ) : (
                <>
                    <span className="sm:hidden">{quantidade}</span>
                    <span className="hidden sm:inline">{textoQuantidade(quantidade)}</span>
                </>
            )}
        </span>
    );
}
