"use client";

import { SCROLL } from "@/lib/scrollbar";
import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { ModalAprovarReserva, type ReservaAprovacao as ReservaModalAprovacao } from "@/features/reservas/ModalAprovarReserva";
import { ModalRecusarReserva } from "@/features/reservas/ModalRecusarReserva";
import { AcaoReservaDialog, type AlvoAcao } from "./AcaoReservaDialog";
import type { AcaoReserva, ReservaAprovacao } from "./types";
import { ROTULO_TIPO, aguardandoSenai, descreverSolicitante, filtrar, formatarPeriodo, type Filtro } from "./utils";
import { Botao } from "@/components/base/Botao";
import { Selo } from "@/components/base/Selo";
import { MensagemErro } from "@/components/base/MensagemErro";
import { CardAprovacao } from "@/components/card/CardAprovacao";
import { CabecalhoPagina } from "@/components/pagina/CabecalhoPagina";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { ContadorBolinha } from "@/components/base/ContadorBolinha";

function Coluna({ titulo, total, erro, vazio, grade = false, children }: {
    titulo: string; total: number; erro: string | null; vazio: string; grade?: boolean; children: ReactNode;
}) {
    return (
        <section className="rounded-3xl bg-[#f4f4fb] p-5 sm:p-6">
            <h2 className="flex items-center gap-3 text-base font-bold text-[#0b0b5e]">
                {titulo}
                <ContadorBolinha total={total} unidade="reservas" />
            </h2>

            {erro ? (
                <MensagemErro className="mt-4">{erro}</MensagemErro>
            ) : total === 0 ? (
                <EstadoVazio icone={CircleCheck} descricao={vazio} className="mt-4" />
            ) : (
                <ul className={grade
                    ? "mt-4 grid gap-3 lg:grid-cols-2"
                    : `mt-4 space-y-3 lg:max-h-[max(20rem,calc(100dvh-19rem))] lg:overflow-y-auto lg:pr-1 ${SCROLL}`}>
                    {children}
                </ul>
            )}
        </section>
    );
}

function Cartao({ r, acoes, aguardando = false }: { r: ReservaAprovacao; acoes: ReactNode; aguardando?: boolean }) {
    return (
        <CardAprovacao
            tipo={r.tipo}
            titulo={r.recurso}
            periodo={
                <>
                    {formatarPeriodo(r.inicio, r.fim)}
                    {r.quantidade !== null && ` · ${r.quantidade} ${r.quantidade === 1 ? "unidade" : "unidades"}`}
                </>
            }
            solicitante={descreverSolicitante(r)}
            selos={
                <>
                    <Selo cor="azul" formato="etiquetaPequena">{ROTULO_TIPO[r.tipo]}</Selo>
                    {r.preAprovadaSenai && <Selo cor="marinho" formato="etiquetaPequena">Pré-Aprovado pelo SENAI</Selo>}
                    {aguardando && <Selo cor="vermelho" formato="etiquetaPequena">Aguardando SENAI</Selo>}
                </>
            }
            acoes={acoes}
        />
    );
}

export function AprovacaoReservas({ role, pendentes, aprovadas, erroPendentes, erroAprovadas }: {
    role: string;
    pendentes: ReservaAprovacao[]; aprovadas: ReservaAprovacao[];
    erroPendentes: string | null; erroAprovadas: string | null;
}) {
    const router = useRouter();
    const filtro: Filtro = "TODAS";
    const [alvo, setAlvo] = useState<AlvoAcao | null>(null);
    const [reservaParaAprovar, setReservaParaAprovar] = useState<ReservaModalAprovacao | null>(null);
    const [reservaIdParaRecusar, setReservaIdParaRecusar] = useState<string | null>(null);

    const pend = useMemo(() => filtrar(pendentes, filtro), [pendentes, filtro]);
    const aprov = useMemo(() => filtrar(aprovadas, filtro), [aprovadas, filtro]);

    const abrir = (reserva: ReservaAprovacao, acao: AcaoReserva) => setAlvo({ reserva, acao });

    const abrirAprovar = (r: ReservaAprovacao) => {
        if (role === "WEG" && aguardandoSenai(r)) return;
        if (r.tipo === "SALA") {
            setReservaParaAprovar({
                id: r.id,
                roomName: r.recurso,
                startAt: r.inicio,
                endAt: r.fim,
                requesterName: r.solicitanteNome,
                requesterRole: r.solicitanteCargo ?? "Solicitante",
                purpose: r.finalidade ?? "Não informada",
            });
        } else {
            abrir(r, "APROVAR");
        }
    };

    const abrirRecusar = (r: ReservaAprovacao) => {
        if (r.tipo === "SALA") {
            setReservaIdParaRecusar(r.id);
        } else {
            abrir(r, "RECUSAR");
        }
    };

    const ehWeg = role === "WEG";

    const acoesPendente = (r: ReservaAprovacao) => {
        const bloqueada = ehWeg && aguardandoSenai(r);

        return (
            <>
                <Botao variante="secundario" tamanho="pequeno" onClick={() => abrirRecusar(r)}>Recusar</Botao>
                <Botao
                    tamanho="pequeno"
                    disabled={bloqueada}
                    title={bloqueada ? "A reserva ainda precisa ser aprovada pelo SENAI" : undefined}
                    onClick={() => abrirAprovar(r)}
                >
                    Aprovar
                </Botao>
            </>
        );
    };

    return (
        <section>
            <CabecalhoPagina
                titulo="Aprovação de Reservas"
                descricao="Aprove ou recuse as reservas pré-aprovadas pelo SENAI e cancele as já aprovadas"
            />

            {ehWeg ? (
                <div className="mt-4 grid items-start gap-6 lg:grid-cols-2">
                    <Coluna
                        titulo="Aguardando aprovação da WEG" total={pend.length} erro={erroPendentes}
                        vazio={pendentes.length === 0 ? "Não há reservas aguardando aprovação no momento." : "Nenhuma pendência deste tipo."}
                    >
                        {pend.map((r) => <Cartao key={r.id} r={r} acoes={acoesPendente(r)} aguardando={aguardandoSenai(r)} />)}
                    </Coluna>

                    <Coluna
                        titulo="Aprovadas" total={aprov.length} erro={erroAprovadas}
                        vazio={aprovadas.length === 0 ? "Nenhuma reserva aprovada no momento." : "Nenhuma reserva aprovada deste tipo."}
                    >
                        {aprov.map((r) => (
                            <Cartao key={r.id} r={r} acoes={
                                <Botao
                                    variante="secundario"
                                    tamanho="pequeno"
                                    onClick={() => abrir(r, "CANCELAR")}
                                >
                                    Cancelar Reserva
                                </Botao>
                            } />
                        ))}
                    </Coluna>
                </div>
            ) : (
                <div className="mt-4">
                    <Coluna
                        titulo="Aguardando aprovação da SENAI" total={pend.length} erro={erroPendentes} grade
                        vazio={pendentes.length === 0 ? "Não há reservas aguardando aprovação no momento." : "Nenhuma pendência deste tipo."}
                    >
                        {pend.map((r) => <Cartao key={r.id} r={r} acoes={acoesPendente(r)} />)}
                    </Coluna>
                </div>
            )}

            <AcaoReservaDialog
                alvo={alvo}
                onClose={() => setAlvo(null)}
                onConcluida={() => { setAlvo(null); router.refresh(); }}
            />

            <ModalAprovarReserva
                reserva={reservaParaAprovar}
                stage={role}
                onClose={() => setReservaParaAprovar(null)}
            />

            <ModalRecusarReserva
                reservationId={reservaIdParaRecusar}
                stage={role}
                onClose={() => setReservaIdParaRecusar(null)}
            />
        </section>
    );
}
