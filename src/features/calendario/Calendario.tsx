"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { gerarDias, nomeDoMes, chaveDia } from "@/lib/calendario";
import { ModalReservasDia, type ReservaDoDia } from "@/features/reservas/ModalReservasDia";
import { Botao } from "@/components/base/Botao";
import { BotaoIcone } from "@/components/base/BotaoIcone";
import { CabecalhoPagina } from "@/components/pagina/CabecalhoPagina";

const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function Calendario({ reservas = [] }: { reservas?: ReservaDoDia[] }) {
    const hoje = new Date();
    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);
    const [mes, setMes] = useState(new Date(hoje.getFullYear(), hoje.getMonth(), 1));

    const diasComReserva = new Set(reservas.map((r) => chaveDia(r.inicio)));

    const mudarMes = (passo: number) =>
        setMes(new Date(mes.getFullYear(), mes.getMonth() + passo, 1));

    const dias = gerarDias(mes);

    return (
        <section className="flex h-[700px] flex-col lg:h-full lg:min-h-0">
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
                    <div className="flex items-center gap-3 rounded-full border border-[#00004D] px-3 py-1.5 text-sm font-semibold text-[#00004D]">
                        <BotaoIcone rotulo="Mês anterior" icone={ChevronLeft} variante="fantasma" tamanho="mini" className="rounded-full text-[#00004D] hover:bg-[#00004D]/10" onClick={() => mudarMes(-1)} />
                        <span className="min-w-28 text-center">{nomeDoMes(mes)}</span>
                        <BotaoIcone rotulo="Próximo mês" icone={ChevronRight} variante="fantasma" tamanho="mini" className="rounded-full text-[#00004D] hover:bg-[#00004D]/10" onClick={() => mudarMes(1)} />
                    </div>
                }
            />

            <div className="mt-6 flex min-h-0 flex-1 flex-col rounded-2xl border border-[#00004D]/50 p-3">
                <div className="rounded-lg bg-[#e8eaf6] px-4 py-2 text-base font-semibold text-[#00004D]">
                    {nomeDoMes(mes)}
                </div>

                <div className="mt-2 grid grid-cols-7 text-center text-xs">
                    {SEMANA.map((nome, i) => (
                        <span key={nome} className={cn("py-2 text-sm font-medium", (i === 0 || i === 6) && "text-[#C0392B]")}>
                            {nome}
                        </span>
                    ))}
                </div>

                <div className="grid flex-1 auto-rows-fr grid-cols-7 gap-px border-t border-[#c5c3dc] bg-[#c5c3dc]">
                    {dias.map((data) => {
                        const doMes = data.getMonth() === mes.getMonth();
                        const fimDeSemana = data.getDay() === 0 || data.getDay() === 6;
                        const temReserva = doMes && diasComReserva.has(chaveDia(data));

                        return (
                            <div
                                key={data.toISOString()}
                                className={cn(
                                    "flex flex-col bg-white p-1.5 text-sm font-medium",
                                    fimDeSemana && "text-[#C0392B]",
                                    !doMes && "text-[#c5c3dc]"
                                )}
                            >
                                {data.getDate()}
                                {temReserva && (
                                    <Botao
                                        tamanho="pequeno"
                                        onClick={() => setDiaSelecionado(data)}
                                        className="mt-auto mb-2 w-full max-w-[200px] rounded-md font-semibold"
                                    >
                                        Ver Reservas
                                    </Botao>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {diaSelecionado && (
                <ModalReservasDia
                    aberto
                    onFechar={() => setDiaSelecionado(null)}
                    dia={diaSelecionado}
                    reservas={reservas.filter((r) => chaveDia(r.inicio) === chaveDia(diaSelecionado))}
                />
            )}
        </section>
    );
}