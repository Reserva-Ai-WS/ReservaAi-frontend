"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CircleX, Info, LoaderCircle, Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Categorias e segmentos de rota usados pela API de reservas. */
type TipoDispositivo = "TABLET" | "NOTEBOOK" | "HEADPHONE";
type SegmentoReserva = "tablets" | "notebooks" | "headphones";

type DisponibilidadeStatus = "idle" | "loading" | "success" | "error";

interface DisponibilidadeResponse {
    quantidadeDisponivel: number;
}

interface ProblemDetails {
    title?: string;
    detail?: string;
    message?: string;
}

interface ReservaDispositivoDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated?: () => void;
}

const DISPOSITIVOS: { value: TipoDispositivo; label: string; plural: string; segmento: SegmentoReserva }[] = [
    { value: "TABLET", label: "Tablet", plural: "tablets", segmento: "tablets" },
    { value: "NOTEBOOK", label: "Notebook", plural: "notebooks", segmento: "notebooks" },
    { value: "HEADPHONE", label: "Fone de ouvido", plural: "fones de ouvido", segmento: "headphones" },
];

const HORARIOS = Array.from({ length: 27 }, (_, index) => {
    const minutos = 7 * 60 + index * 30;
    const hora = Math.floor(minutos / 60).toString().padStart(2, "0");
    const minuto = (minutos % 60).toString().padStart(2, "0");
    return `${hora}:${minuto}`;
});

function dataLocalHoje() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function mensagemDoProblema(problema: ProblemDetails, padrao: string) {
    return problema.detail ?? problema.title ?? problema.message ?? padrao;
}

async function lerProblema(response: Response): Promise<ProblemDetails> {
    return response.json().catch(() => ({} as ProblemDetails));
}

export function ReservaDispositivoDialog({
                                             open,
                                             onOpenChange,
                                             onCreated,
                                         }: ReservaDispositivoDialogProps) {
    const [tipo, setTipo] = useState<TipoDispositivo>("TABLET");
    const [quantidade, setQuantidade] = useState(1);
    const [data, setData] = useState(dataLocalHoje);
    const [horaInicio, setHoraInicio] = useState("08:00");
    const [horaFim, setHoraFim] = useState("10:00");
    const [finalidade, setFinalidade] = useState("");
    const [saving, setSaving] = useState(false);
    const [statusDisponibilidade, setStatusDisponibilidade] = useState<DisponibilidadeStatus>("idle");
    const [quantidadeDisponivel, setQuantidadeDisponivel] = useState<number | null>(null);
    const [erroDisponibilidade, setErroDisponibilidade] = useState("");

    const dispositivoSelecionado = useMemo(
        () => DISPOSITIVOS.find((dispositivo) => dispositivo.value === tipo) ?? DISPOSITIVOS[0],
        [tipo],
    );

    const horarioValido = horaInicio < horaFim;
    const dataMinima = dataLocalHoje();
    const quantidadeAcimaDoEstoque = quantidadeDisponivel !== null && quantidade > quantidadeDisponivel;
    const podeEnviar =
        !saving &&
        statusDisponibilidade === "success" &&
        quantidadeDisponivel !== null &&
        quantidadeDisponivel >= 1 &&
        quantidade >= 1 &&
        !quantidadeAcimaDoEstoque &&
        Boolean(data) &&
        horarioValido &&
        finalidade.trim().length >= 3;

    function limparFormulario() {
        setTipo("TABLET");
        setQuantidade(1);
        setData(dataLocalHoje());
        setHoraInicio("08:00");
        setHoraFim("10:00");
        setFinalidade("");
        setStatusDisponibilidade("idle");
        setQuantidadeDisponivel(null);
        setErroDisponibilidade("");
    }

    function fechar() {
        if (saving) return;
        limparFormulario();
        onOpenChange(false);
    }

    useEffect(() => {
        if (!open) return;

        if (!data || !horarioValido || data < dataMinima) {
            setStatusDisponibilidade("idle");
            setQuantidadeDisponivel(null);
            setErroDisponibilidade(
                data < dataMinima
                    ? "Escolha uma data de hoje em diante."
                    : "O horário final deve ser posterior ao horário inicial.",
            );
            return;
        }

        const controller = new AbortController();
        const dispositivo = DISPOSITIVOS.find((item) => item.value === tipo) ?? DISPOSITIVOS[0];
        const query = new URLSearchParams({ data, inicio: horaInicio, fim: horaFim });

        setStatusDisponibilidade("loading");
        setQuantidadeDisponivel(null);
        setErroDisponibilidade("");

        fetch(`/api/reservas/${dispositivo.segmento}/disponibilidade?${query.toString()}`, {
            method: "GET",
            headers: { Accept: "application/json, application/problem+json" },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    const problema = await lerProblema(response);
                    throw new Error(
                        mensagemDoProblema(
                            problema,
                            "Não foi possível consultar o estoque para esse período.",
                        ),
                    );
                }

                const disponibilidade = (await response.json()) as DisponibilidadeResponse;
                if (
                    !Number.isInteger(disponibilidade.quantidadeDisponivel) ||
                    disponibilidade.quantidadeDisponivel < 0
                ) {
                    throw new Error("A API retornou uma quantidade disponível inválida.");
                }

                setQuantidadeDisponivel(disponibilidade.quantidadeDisponivel);
                setStatusDisponibilidade("success");
                setErroDisponibilidade("");
            })
            .catch((error: unknown) => {
                if (error instanceof DOMException && error.name === "AbortError") return;
                if (error instanceof Error && error.name === "AbortError") return;
                setQuantidadeDisponivel(null);
                setStatusDisponibilidade("error");
                setErroDisponibilidade(
                    error instanceof Error
                        ? error.message
                        : "Não foi possível consultar a disponibilidade.",
                );
            });

        return () => controller.abort();
    }, [open, tipo, data, horaInicio, horaFim, horarioValido, dataMinima]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (data < dataMinima) {
            toast.error("Escolha uma data de hoje em diante.");
            return;
        }
        if (!horarioValido) {
            toast.error("O horário final deve ser posterior ao horário inicial.");
            return;
        }
        if (quantidade < 1) {
            toast.error("A quantidade mínima é 1 dispositivo.");
            return;
        }
        if (statusDisponibilidade !== "success" || quantidadeDisponivel === null) {
            toast.error("Consulte a disponibilidade antes de solicitar a reserva.");
            return;
        }
        if (quantidade > quantidadeDisponivel) {
            toast.error(`Há somente ${quantidadeDisponivel} ${dispositivoSelecionado.plural} disponíveis nesse período.`);
            return;
        }
        if (finalidade.trim().length < 3) {
            toast.error("Informe a justificativa da reserva.");
            return;
        }

        setSaving(true);

        const payload = {
            quantidade,
            inicio: `${data}T${horaInicio}:00`,
            fim: `${data}T${horaFim}:00`,
            finalidade: finalidade.trim(),
        };

        try {
            const response = await fetch(`/api/reservas/${dispositivoSelecionado.segmento}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json, application/problem+json",
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const problema = await lerProblema(response);
                throw new Error(
                    mensagemDoProblema(problema, "Não foi possível solicitar a reserva."),
                );
            }

            toast.success("Solicitação de reserva enviada com sucesso!");
            limparFormulario();
            onOpenChange(false);
            onCreated?.();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Ocorreu um erro ao solicitar a reserva.",
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) fechar();
                else onOpenChange(true);
            }}
        >
            <DialogContent
                showCloseButton={false}
                className="max-h-[92dvh] w-[calc(100%-24px)] max-w-[700px] gap-0 overflow-y-auto rounded-[30px] border-0 bg-white p-0 font-[family-name:var(--font-poppins)] text-[#171721] shadow-xl outline-none ring-0 sm:max-w-[700px]"
                onInteractOutside={(event) => {
                    if (saving) event.preventDefault();
                }}
                onEscapeKeyDown={(event) => {
                    if (saving) event.preventDefault();
                }}
            >
                <form onSubmit={handleSubmit} className="relative px-6 pb-7 pt-9 sm:px-[50px] sm:pb-[50px] sm:pt-[50px]">
                    <button
                        type="button"
                        onClick={fechar}
                        disabled={saving}
                        aria-label="Fechar formulário de reserva"
                        className="absolute right-5 top-5 flex h-[34px] w-[34px] items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[25px] sm:top-[25px]"
                    >
                        <CircleX className="h-[34px] w-[34px]" strokeWidth={2.4} />
                    </button>

                    <DialogHeader className="mb-8 gap-0 pr-10 text-left sm:mb-10">
                        <DialogTitle className="font-[family-name:var(--font-poppins)] text-[26px] font-bold leading-tight tracking-[-0.7px] text-[#080b59] sm:text-[34px]">
                            Nova Reserva de Dispositivo
                        </DialogTitle>
                        <DialogDescription className="mt-2 font-[family-name:var(--font-poppins)] text-[16px] leading-5 text-[#171721]">
                            Reserva - Dispositivo
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-[18px]">
                        <div className="space-y-[7px]">
                            <label htmlFor="reserva-dispositivo-tipo" className="block text-[16px] font-semibold leading-5">
                                Dispositivo
                            </label>
                            <select
                                id="reserva-dispositivo-tipo"
                                value={tipo}
                                disabled={saving}
                                onChange={(event) => {
                                    setTipo(event.target.value as TipoDispositivo);
                                    setQuantidade(1);
                                }}
                                className="h-[56px] w-full appearance-none rounded-[14px] border border-[#272477] bg-[#f7f7fb] px-6 pr-12 text-[16px] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                                style={{
                                    backgroundImage:
                                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%230b0b0b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                                    backgroundPosition: "right 22px center",
                                    backgroundRepeat: "no-repeat",
                                }}
                            >
                                {DISPOSITIVOS.map((dispositivo) => (
                                    <option key={dispositivo.value} value={dispositivo.value}>
                                        {dispositivo.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-[1fr_1fr] sm:items-end">
                            <div className="space-y-[7px]">
                                <label className="block text-[16px] font-semibold leading-5" id="reserva-quantidade-label">
                                    Quantidade
                                </label>
                                <div className="flex gap-2" aria-labelledby="reserva-quantidade-label">
                                    <button
                                        type="button"
                                        aria-label="Diminuir quantidade"
                                        disabled={saving || quantidade <= 1}
                                        onClick={() => setQuantidade((valor) => Math.max(1, valor - 1))}
                                        className="flex h-[56px] w-[60px] shrink-0 items-center justify-center rounded-[13px] border border-[#222] text-xl font-semibold hover:bg-[#f7f7fb] disabled:opacity-40"
                                    >
                                        <Minus size={20} />
                                    </button>
                                    <output className="flex h-[56px] min-w-0 flex-1 items-center justify-center rounded-[13px] border border-[#272477] bg-[#f7f7fb] text-[17px] font-semibold" aria-live="polite">
                                        {quantidade}
                                    </output>
                                    <button
                                        type="button"
                                        aria-label="Aumentar quantidade"
                                        disabled={
                                            saving ||
                                            statusDisponibilidade !== "success" ||
                                            quantidadeDisponivel === null ||
                                            quantidade >= quantidadeDisponivel
                                        }
                                        onClick={() => setQuantidade((valor) => Math.min(quantidadeDisponivel ?? valor, valor + 1))}
                                        className="flex h-[56px] w-[60px] shrink-0 items-center justify-center rounded-[13px] border border-[#222] text-xl font-semibold hover:bg-[#f7f7fb] disabled:opacity-40"
                                    >
                                        <Plus size={20} />
                                    </button>
                                </div>
                            </div>

                            <div className="flex min-h-[56px] items-center gap-3 rounded-[15px] bg-[#e8eef9] px-4 py-3 text-[#18314b]">
                                <Info className="h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                                <p className="text-[12px] leading-[18px]" aria-live="polite">
                                    {statusDisponibilidade === "loading" && "Consultando disponibilidade para o período..."}
                                    {statusDisponibilidade === "success" && quantidadeDisponivel !== null &&
                                        (quantidadeDisponivel === 0
                                            ? `Não há ${dispositivoSelecionado.plural} disponíveis nesse período.`
                                            : `Há ${quantidadeDisponivel} ${dispositivoSelecionado.plural} disponíveis para o período selecionado.`)}
                                    {statusDisponibilidade === "error" && (erroDisponibilidade || "Não foi possível consultar o estoque.")}
                                    {statusDisponibilidade === "idle" && (erroDisponibilidade || "Selecione a data e o período para consultar o estoque.")}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-[7px]">
                            <label htmlFor="reserva-dispositivo-data" className="block text-[16px] font-semibold leading-5">
                                Data
                            </label>
                            <input
                                id="reserva-dispositivo-data"
                                type="date"
                                value={data}
                                min={dataMinima}
                                disabled={saving}
                                onChange={(event) => setData(event.target.value)}
                                required
                                className="h-[56px] w-full rounded-[14px] border border-[#272477] bg-[#f7f7fb] px-6 text-[16px] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-[7px]">
                                <label htmlFor="reserva-dispositivo-inicio" className="block text-[16px] font-semibold leading-5">
                                    Horário - Início
                                </label>
                                <select
                                    id="reserva-dispositivo-inicio"
                                    value={horaInicio}
                                    disabled={saving}
                                    onChange={(event) => setHoraInicio(event.target.value)}
                                    className="h-[56px] w-full rounded-[14px] border border-[#272477] bg-[#f7f7fb] px-6 text-[16px] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                                >
                                    {HORARIOS.map((horario) => <option key={horario} value={horario}>{horario}</option>)}
                                </select>
                            </div>
                            <div className="space-y-[7px]">
                                <label htmlFor="reserva-dispositivo-fim" className="block text-[16px] font-semibold leading-5">
                                    Horário - Fim
                                </label>
                                <select
                                    id="reserva-dispositivo-fim"
                                    value={horaFim}
                                    disabled={saving}
                                    onChange={(event) => setHoraFim(event.target.value)}
                                    className="h-[56px] w-full rounded-[14px] border border-[#272477] bg-[#f7f7fb] px-6 text-[16px] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                                >
                                    {HORARIOS.map((horario) => <option key={horario} value={horario}>{horario}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-[7px]">
                            <label htmlFor="reserva-dispositivo-finalidade" className="block text-[16px] font-semibold leading-5">
                                Justificativa / finalidade
                            </label>
                            <textarea
                                id="reserva-dispositivo-finalidade"
                                value={finalidade}
                                onChange={(event) => setFinalidade(event.target.value)}
                                disabled={saving}
                                required
                                minLength={3}
                                maxLength={500}
                                rows={3}
                                placeholder="Explique para que o dispositivo será utilizado..."
                                className="w-full resize-y rounded-[14px] border border-[#272477] bg-[#f7f7fb] px-5 py-3 text-[15px] outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                            />
                        </div>

                        {quantidadeAcimaDoEstoque && (
                            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                Você solicitou {quantidade}, mas só há {quantidadeDisponivel} disponíveis neste período.
                            </p>
                        )}

                        <div className="flex items-start gap-3 rounded-[15px] bg-[#e8eef9] px-5 py-4 text-[#18314b]">
                            <Info className="mt-0.5 h-[20px] w-[20px] shrink-0 fill-[#102e45] text-[#e8eef9]" />
                            <p className="text-[12px] leading-[18px]">
                                A disponibilidade é verificada para a data e o horário escolhidos. A solicitação só será enviada quando houver estoque suficiente e todos os campos obrigatórios estiverem preenchidos.
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-3 sm:mt-5 sm:flex-row sm:gap-[23px]">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={fechar}
                            className="h-[55px] flex-1 rounded-[13px] border border-[#272477] bg-white text-[18px] font-semibold text-[#080b59] shadow-none hover:bg-[#f7f7fb] hover:text-[#080b59]"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            disabled={!podeEnviar}
                            className="h-[55px] flex-1 rounded-[13px] bg-[#073780] text-[18px] font-semibold text-white shadow-none hover:bg-[#052b66]"
                        >
                            {saving ? <><LoaderCircle className="mr-2 h-5 w-5 animate-spin" /> Enviando...</> : "Solicitar Reserva"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
