"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CircleCheck, DoorOpen, Headphones, Laptop, Tablet, type LucideIcon } from "lucide-react";
import type { TipoReserva } from "@/features/reservas/types";
import { ModalAprovarReserva, type ReservaAprovacao as ReservaModalAprovacao } from "@/features/reservas/ModalAprovarReserva";
import { ModalRecusarReserva } from "@/features/reservas/ModalRecusarReserva";
import { AcaoReservaDialog, type AlvoAcao } from "./AcaoReservaDialog";
import type { AcaoReserva, ReservaAprovacao } from "./types";
import { ROTULO_TIPO, descreverSolicitante, filtrar, formatarPeriodo, type Filtro } from "./utils";

const ICONE: Record<TipoReserva, LucideIcon> = { SALA: DoorOpen, TABLET: Tablet, NOTEBOOK: Laptop, HEADPHONE: Headphones };

const FILTROS: { id: Filtro; label: string; Icone: LucideIcon }[] = [
    { id: "TODAS", label: "Todas", Icone: CalendarDays },
    { id: "SALAS", label: "Salas", Icone: DoorOpen },
    { id: "DISPOSITIVOS", label: "Dispositivos", Icone: Laptop },
];

const BOTAO = "h-8 cursor-pointer rounded-lg px-6 text-xs font-semibold";
const SECUNDARIO = `${BOTAO} border border-[#0b0b5e] bg-white text-[#0b0b5e] hover:bg-slate-50`;
const PRIMARIO = `${BOTAO} bg-[#0b3a78] text-white hover:bg-[#09305f]`;

function Coluna({ titulo, total, erro, vazio, grade = false, children }: {
    titulo: string; total: number; erro: string | null; vazio: string; grade?: boolean; children: ReactNode;
}) {
    return (
        <section className="rounded-3xl bg-[#f4f4fb] p-5 sm:p-6">
            <h2 className="flex items-center gap-3 text-base font-bold text-[#0b0b5e]">
                {titulo}
                <span aria-label={`${total} reservas`} className="grid size-5 place-items-center rounded-full bg-[#0b0b5e] text-xs font-semibold text-white">
                    {total}
                </span>
            </h2>

            {erro ? (
                <p role="alert" className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{erro}</p>
            ) : total === 0 ? (
                <div className="mt-4 flex flex-col items-center gap-2 py-12 text-center">
                    <CircleCheck className="size-10 text-slate-400" />
                    <p className="max-w-xs text-sm text-slate-600">{vazio}</p>
                </div>
            ) : (
                <ul className={grade
                    ? "mt-4 grid gap-3 lg:grid-cols-2"
                    : "mt-4 max-h-[34rem] space-y-3 overflow-y-auto pr-1"}>
                    {children}
                </ul>
            )}
        </section>
    );
}

function Cartao({ r, acoes }: { r: ReservaAprovacao; acoes: ReactNode }) {
    const Icone = ICONE[r.tipo];
    return (
        <li className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#0b0b5e] text-white">
                    <Icone className="size-5" />
                </span>
                <div className="min-w-0">
                    <h3 className="truncate font-bold text-[#0b0b5e]">{r.recurso}</h3>
                    <p className="text-xs text-slate-600">
                        {formatarPeriodo(r.inicio, r.fim)}
                        {r.quantidade !== null && ` · ${r.quantidade} ${r.quantidade === 1 ? "unidade" : "unidades"}`}
                    </p>
                </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">{descreverSolicitante(r)}</p>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                    <span className="inline-flex h-6 items-center rounded-md bg-blue-100 px-2 text-[11px] font-semibold text-blue-700">
                        {ROTULO_TIPO[r.tipo]}
                    </span>
                    {r.preAprovadaSenai && (
                        <span className="inline-flex h-6 items-center rounded-md bg-[#e1e7f5] px-2 text-[11px] font-semibold text-[#0b0b5e]">
                            Pré-Aprovado pelo SENAI
                        </span>
                    )}
                </div>
                <div className="flex gap-2">{acoes}</div>
            </div>
        </li>
    );
}

export function AprovacaoReservas({ role, pendentes, aprovadas, erroPendentes, erroAprovadas }: {
    role: string;
    pendentes: ReservaAprovacao[]; aprovadas: ReservaAprovacao[];
    erroPendentes: string | null; erroAprovadas: string | null;
}) {
    const router = useRouter();
    const [filtro, setFiltro] = useState<Filtro>("TODAS");
    const [alvo, setAlvo] = useState<AlvoAcao | null>(null);
    const [reservaParaAprovar, setReservaParaAprovar] = useState<ReservaModalAprovacao | null>(null);
    const [reservaIdParaRecusar, setReservaIdParaRecusar] = useState<string | null>(null);

    const pend = useMemo(() => filtrar(pendentes, filtro), [pendentes, filtro]);
    const aprov = useMemo(() => filtrar(aprovadas, filtro), [aprovadas, filtro]);

    const abrir = (reserva: ReservaAprovacao, acao: AcaoReserva) => setAlvo({ reserva, acao });

    const abrirAprovar = (r: ReservaAprovacao) => {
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

    const acoesPendente = (r: ReservaAprovacao) => (
        <>
            <button type="button" className={SECUNDARIO} onClick={() => abrirRecusar(r)}>Recusar</button>
            <button type="button" className={PRIMARIO} onClick={() => abrirAprovar(r)}>Aprovar</button>
        </>
    );

    return (
        <section>
            <h1 className="text-4xl font-bold text-[#00004D]">Aprovação de Reservas</h1>
            <p className="mt-1 text-base text-[#151520]">
                Aprove ou recuse as reservas pré-aprovadas pelo SENAI e cancele as já aprovadas
            </p>

            {ehWeg ? (
                <div className="mt-4 grid items-start gap-6 lg:grid-cols-2">
                    <Coluna
                        titulo="Aguardando aprovação da WEG" total={pend.length} erro={erroPendentes}
                        vazio={pendentes.length === 0 ? "Não há reservas aguardando aprovação no momento." : "Nenhuma pendência deste tipo."}
                    >
                        {pend.map((r) => <Cartao key={r.id} r={r} acoes={acoesPendente(r)} />)}
                    </Coluna>

                    <Coluna
                        titulo="Aprovadas" total={aprov.length} erro={erroAprovadas}
                        vazio={aprovadas.length === 0 ? "Nenhuma reserva aprovada no momento." : "Nenhuma reserva aprovada deste tipo."}
                    >
                        {aprov.map((r) => (
                            <Cartao key={r.id} r={r} acoes={
                                <button type="button" className={SECUNDARIO} onClick={() => abrir(r, "CANCELAR")}>Cancelar Reserva</button>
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
