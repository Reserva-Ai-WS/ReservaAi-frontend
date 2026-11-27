"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CampoTexto } from "@/components/form/CampoTexto";
import { CampoSelect } from "@/components/form/CampoSelect";
import { SeletorQuantidade } from "@/components/form/SeletorQuantidade";
import { ApiError, ERRO_CONEXAO } from "@/lib/problem";
import { solicitarReservaDispositivo } from "./api";
import { consultarDispositivosDisponiveis } from "./disponibilidade";
import { dataComAntecedencia } from "./novaReserva";
import { HORA_MAX, HORA_MIN, foraDoExpediente, inicioNoPassado, ehFimDeSemana } from "./contrato";
import {
    DISPOSITIVOS, errosDoProblema, normalizarTipo, validar,
    type CampoDispositivo, type ErrosDispositivo, type NovaReservaDispositivoForm, type TipoDispositivo,
} from "./novaReservaDispositivo";
import { BotaoFechar } from "@/components/base/BotaoFechar";
import { Botao } from "@/components/base/Botao";
import { Aviso } from "@/components/base/Aviso";
import { MensagemErro } from "@/components/base/MensagemErro";

interface Props {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    tipoInicial?: string;
}

function Formulario({ tipoInicial, onCancelar, onSucesso }: {
    tipoInicial?: string; onCancelar: () => void; onSucesso: () => void;
}) {
    const router = useRouter();
    const [valores, setValores] = useState<NovaReservaDispositivoForm>({
        tipo: normalizarTipo(tipoInicial) ?? "", quantidade: "1", data: "", horaInicio: "", horaFim: "", justificativa: "",
    });
    const [erros, setErros] = useState<ErrosDispositivo>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [resultado, setResultado] = useState<{ chave: string; disponivel: number | null } | null>(null);

    const horaFim = valores.horaFim;

    const periodoValido = !!valores.data && !!valores.horaInicio && !!horaFim && horaFim > valores.horaInicio
        && !ehFimDeSemana(valores.data)
        && !foraDoExpediente(valores.horaInicio) && !foraDoExpediente(horaFim)
        && valores.data >= dataComAntecedencia(0) && !inicioNoPassado(valores.data, valores.horaInicio);
    const chave = valores.tipo
        ? [valores.tipo, periodoValido ? valores.data : "", periodoValido ? valores.horaInicio : "", periodoValido ? horaFim : ""].join("|")
        : null;

    useEffect(() => {
        if (!chave) return;
        const [tipo, data, inicio, fim] = chave.split("|");
        const cancelar = new AbortController();

        consultarDispositivosDisponiveis(tipo as TipoDispositivo, data, inicio, fim, cancelar.signal)
            .then((disponivel) => setResultado({ chave, disponivel }))
            .catch(() => { if (!cancelar.signal.aborted) setResultado({ chave, disponivel: null }); });

        return () => cancelar.abort();
    }, [chave]);

    const disponivel = chave && resultado?.chave === chave ? resultado.disponivel : null;
    const buscando = !!chave && resultado?.chave !== chave;
    const dispositivo = DISPOSITIVOS.find((d) => d.id === valores.tipo);

    const atual = Number.isInteger(Number(valores.quantidade)) && Number(valores.quantidade) >= 1 ? Number(valores.quantidade) : 1;
    const quantidadeFinal = disponivel !== null && disponivel >= 1 && atual > disponivel ? disponivel : atual;

    function alterar(nome: CampoDispositivo, valor: string) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined }));
        setErroGeral(null);
    }

    function textoEstoque() {
        if (!dispositivo) return "Selecione o dispositivo para ver a quantidade disponível.";
        if (buscando) return "Verificando a disponibilidade...";
        if (disponivel === null) return "A quantidade indisponível. Verifique se preencheu todos os campos.";
        if (disponivel === 0) return `Não há ${dispositivo.plural} disponíveis ${periodoValido ? "neste período" : "no momento"}.`;
        return disponivel === 1
            ? "Tem 1 unidade disponível para reserva"
            : `Tem ${disponivel} unidades disponíveis para reserva`;
    }

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const dados = { ...valores, quantidade: String(quantidadeFinal), horaFim };
        const invalidos = validar(dados, disponivel);
        if (Object.keys(invalidos).length) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            const livres = await consultarDispositivosDisponiveis(
                dados.tipo as TipoDispositivo, dados.data, dados.horaInicio, dados.horaFim,
            );
            if (livres !== null && Number(dados.quantidade) > livres) {
                setErros({
                    quantidade: livres === 0
                        ? "Não há unidades disponíveis para este período."
                        : `Quantidade máxima disponível: ${livres}.`,
                });
                setResultado({ chave: chave ?? "", disponivel: livres });
                return;
            }

            await solicitarReservaDispositivo(dados);
            toast.success("Reserva solicitada! Ela ficará pendente até ser aprovada.");
            router.refresh();
            onSucesso();
        } catch (e) {
            if (!(e instanceof ApiError)) {
                setErroGeral(ERRO_CONEXAO);
                return;
            }
            const porCampo = errosDoProblema(e.problema);
            if (Object.keys(porCampo).length) setErros(porCampo);
            else setErroGeral(e.message);
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="mt-4 space-y-4">
            <CampoSelect
                id="tipo"
                rotulo="Dispositivo"
                value={valores.tipo}
                disabled={enviando}
                onChange={(e) => alterar("tipo", e.target.value)}
                opcoes={DISPOSITIVOS.map((d) => ({ valor: d.id, rotulo: d.rotulo }))}
                erro={erros.tipo}
            />

            <SeletorQuantidade
                id="quantidade"
                rotulo="Quantidade"
                valor={quantidadeFinal}
                onChange={(n) => alterar("quantidade", String(n))}
                max={disponivel}
                disabled={enviando}
                aumentarDesabilitado={buscando}
                erro={erros.quantidade}
            >
                <Aviso aria-live="polite" className="min-h-0 min-w-[12rem] flex-1">{textoEstoque()}</Aviso>
            </SeletorQuantidade>

            <CampoTexto
                id="data"
                rotulo="Data"
                type="date"
                min={dataComAntecedencia(0)}
                value={valores.data}
                disabled={enviando}
                onChange={(e) => alterar("data", e.target.value)}
                erro={erros.data}
            />

            <div className="grid grid-cols-2 gap-4">
                <CampoTexto
                    id="horaInicio"
                    rotulo="Horário - Início"
                    type="time"
                    min={HORA_MIN}
                    max={HORA_MAX}
                    value={valores.horaInicio}
                    disabled={enviando}
                    onChange={(e) => alterar("horaInicio", e.target.value)}
                    erro={erros.horaInicio}
                />
                <CampoTexto
                    id="horaFim"
                    rotulo="Horário - Fim"
                    type="time"
                    min={HORA_MIN}
                    max={HORA_MAX}
                    value={valores.horaFim}
                    disabled={enviando}
                    onChange={(e) => alterar("horaFim", e.target.value)}
                    erro={erros.horaFim}
                />
            </div>

            <CampoTexto
                id="justificativa"
                rotulo="Finalidade"
                value={valores.justificativa}
                disabled={enviando}
                maxLength={500}
                autoComplete="off"
                onChange={(e) => alterar("justificativa", e.target.value)}
                placeholder="Ex.: Aula prática, reunião de equipe"
                erro={erros.justificativa}
            />

            <Aviso>Se a quantidade pedida não estiver disponível no período, o sistema avisa antes de enviar a solicitação</Aviso>

            {erroGeral && <MensagemErro>{erroGeral}</MensagemErro>}

            <div className="grid grid-cols-2 gap-4">
                <Botao variante="secundario" disabled={enviando} onClick={onCancelar}>Cancelar</Botao>
                <Botao type="submit" carregando={enviando} textoCarregando="Enviando...">Solicitar Reserva</Botao>
            </div>
        </form>
    );
}

export function ModalNovaReservaDispositivo({ open, onOpenChange, tipoInicial }: Props) {
    const fechar = () => onOpenChange(false);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-8"
            >
                <BotaoFechar onClick={fechar} />

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Nova Reserva de Dispositivo</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Reserva - Dispositivo</DialogDescription>

                <Formulario key={tipoInicial ?? "nenhum"} tipoInicial={tipoInicial} onCancelar={fechar} onSucesso={fechar} />
            </DialogContent>
        </Dialog>
    );
}
