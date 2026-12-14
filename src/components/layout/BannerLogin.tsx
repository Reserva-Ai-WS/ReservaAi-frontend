import { Check, ChevronLeft, ChevronRight, Menu } from "lucide-react";
import { ICONES_RECURSO } from "@/components/card/IconeRecurso";
import { LOGOS_WEG_SENAI } from "./logosWegSenai";

const IconeTablet = ICONES_RECURSO.TABLET;

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const DIAS = [
    { dia: 29, doMes: false },
    { dia: 30, doMes: false },
    ...Array.from({ length: 31 }, (_, i) => ({ dia: i + 1, doMes: true })),
    { dia: 1, doMes: false },
    { dia: 2, doMes: false },
];

const RESERVAS: Record<number, number> = { 7: 1, 10: 2, 16: 1, 22: 3 };
const HOJE = 14;

export function BannerLogin() {
    return (
        <section aria-label="Reserva Aí: WEG e SENAI" className="banner-login">
            <div aria-hidden="true" className="banner-cena">
                <Celular className="celular-esquerda" />
                <Celular className="celular-direita" />
                <Celular className="celular-principal" />

                <span className="banner-anel anel-1" />
                <span className="banner-anel anel-2" />
                <span className="banner-anel anel-3" />

                <div className="banner-cartao cartao-aviso">
                    <span className="aviso-icone"><Check strokeWidth={3} /></span>
                    <span>
                        <strong>Reserva aprovada</strong>
                        <small>Sala de Conectividade · 15:00</small>
                    </span>
                </div>
                <div className="banner-cartao cartao-data">
                    <small>DEZ</small>
                    <strong>17</strong>
                </div>
                <div className="banner-cartao cartao-pilula">
                    <span className="pilula-ponto" />
                    3 reservas hoje
                </div>
                <div className="banner-cartao cartao-dispositivo">
                    <span className="dispositivo-icone"><IconeTablet /></span>
                    <span>
                        <strong>Tablet reservado</strong>
                        <small>Devolver até 17:30</small>
                    </span>
                </div>
            </div>

            <footer className="banner-rodape">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={LOGOS_WEG_SENAI} alt="WEG e SENAI" className="banner-logos" />
                <hr />
                <p>Copyright ©2026 CentroWEG - Todos os direitos reservados</p>
            </footer>
        </section>
    );
}

function Celular({ className }: { className: string }) {
    return (
        <div className={`celular ${className}`}>
            <div className="celular-tela">
                <div className="celular-topo">
                    <div className="celular-status">
                        <span>16:45</span>
                        <span className="celular-camera" />
                        <span className="celular-icones">
                            <span />
                            <span />
                        </span>
                    </div>
                    <div className="celular-cabecalho">
                        <span className="celular-logo">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/images/logo-light.png" alt="" />
                            Reserva Aí!
                        </span>
                        <Menu className="celular-menu" />
                    </div>
                </div>

                <div className="celular-conteudo">
                    <p className="celular-titulo">Calendário de Reservas</p>
                    <p className="celular-texto">Veja as datas disponíveis para reserva de sala e dispositivos.</p>

                    <div className="celular-controles">
                        <span className="celular-mes">
                            <ChevronLeft className="celular-seta" />
                            Dezembro 2026
                            <ChevronRight className="celular-seta" />
                        </span>
                        <span className="celular-hoje">Hoje</span>
                    </div>

                    <div className="celular-calendario">
                        <div className="celular-semana">
                            {SEMANA.map((d, i) => (
                                <span key={d} className={i === 0 || i === 6 ? "fim" : undefined}>{d}</span>
                            ))}
                        </div>
                        <div className="celular-grade">
                            {DIAS.map(({ dia, doMes }, i) => {
                                const fim = i % 7 === 0 || i % 7 === 6;
                                const quantidade = doMes ? RESERVAS[dia] : undefined;
                                const classes = [
                                    "dia",
                                    fim && "fim",
                                    !doMes && "fora",
                                    doMes && dia === HOJE && "hoje",
                                ]
                                    .filter(Boolean)
                                    .join(" ");
                                return (
                                    <span key={i} className={classes}>
                                        {dia}
                                        {quantidade && <span className="quantidade">{quantidade}</span>}
                                    </span>
                                );
                            })}
                        </div>
                    </div>

                    <p className="celular-subtitulo">Reservas do mês</p>
                    <span className="celular-item">
                        Seg, 7 de dez
                        <span className="celular-selo">1 reserva</span>
                    </span>
                    <span className="celular-item">
                        Qui, 10 de dez
                        <span className="celular-selo">2 reservas</span>
                    </span>
                </div>
            </div>
        </div>
    );
}
