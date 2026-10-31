"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronDown, CircleX, Info } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Campo, classeCampo } from "@/components/form/Campo";
import type { SalaOpcao } from "@/features/reservas/novaReserva";
import { lerProblema, mensagemDe } from "@/lib/problem";
import { cn } from "@/lib/utils";

export type SalaEditavel = SalaOpcao & { disponivel?: boolean };

interface Props {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    salas: SalaEditavel[];
    role: string;
}

interface Erros {
    salaId?: string;
    disponivel?: string;
}

const STATUS = [
    { valor: true, rotulo: "Disponível", classe: "bg-[#5fdc8f] text-[#0b0b5e]" },
    { valor: false, rotulo: "Indisponível", classe: "bg-[#ee5648] text-white" },
];

function Formulario({ salas, onCancelar, onSucesso, enviando, setEnviando }: {
    salas: SalaEditavel[]; onCancelar: () => void; onSucesso: () => void;
    enviando: boolean; setEnviando: (valor: boolean) => void;
}) {
    const router = useRouter();
    const [salaId, setSalaId] = useState("");
    const [disponivel, setDisponivel] = useState<boolean | null>(null);
    const [erros, setErros] = useState<Erros>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);

    function escolherSala(id: string) {
        setSalaId(id);
        const atual = salas.find((s) => String(s.id) === id)?.disponivel;
        setDisponivel(typeof atual === "boolean" ? atual : null);
        setErros({});
        setErroGeral(null);
    }

    function escolherStatus(valor: boolean) {
        setDisponivel(valor);
        setErros((e) => ({ ...e, disponivel: undefined }));
        setErroGeral(null);
    }

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const invalidos: Erros = {};
        if (!salaId) invalidos.salaId = "Selecione a sala.";
        if (disponivel === null) invalidos.disponivel = "Selecione o status.";
        if (invalidos.salaId || invalidos.disponivel || disponivel === null) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            const res = await fetch(`/api/salas/${encodeURIComponent(salaId)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ disponivel }),
            });

            if (res.ok) {
                toast.success(disponivel ? "Sala marcada como disponível." : "Sala marcada como indisponível.");
                router.refresh();
                onSucesso();
                return;
            }

            const problema = await lerProblema(res);
            const doStatus = problema.errors?.find((x) => x.field === "available")?.message;
            if (doStatus) setErros({ disponivel: doStatus });
            else setErroGeral(mensagemDe(problema, "Não foi possível alterar a sala."));
        } catch {
            setErroGeral("Não foi possível conectar ao servidor. Tente novamente em instantes.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="mt-6 space-y-5">
            <Campo id="salaId" rotulo="Sala escolhida" erro={erros.salaId}>
                <div className="relative">
                    <select
                        id="salaId" value={salaId} disabled={enviando} onChange={(e) => escolherSala(e.target.value)}
                        aria-invalid={!!erros.salaId} aria-describedby={erros.salaId ? "salaId-erro" : undefined}
                        className={`${classeCampo(erros.salaId)} ${salaId ? "" : "text-slate-400"} h-[55px] w-full appearance-none rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[25px] pr-12 font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60`}
                    >
                        <option value="">Selecione</option>
                        {salas.map((s) => (
                            <option key={s.id} value={String(s.id)} className="text-[#151520]">{s.nome}</option>
                        ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2" />
                </div>
            </Campo>

            <div className="space-y-2">
                <p id="status-rotulo" className="text-base font-semibold text-[#151520]">Status</p>
                <div role="group" aria-labelledby="status-rotulo" className="grid grid-cols-2 gap-4">
                    {STATUS.map((o) => {
                        const ativo = disponivel === o.valor;
                        return (
                            <button
                                key={o.rotulo} type="button" aria-pressed={ativo} disabled={enviando}
                                onClick={() => escolherStatus(o.valor)}
                                className={cn(
                                    "flex h-12 items-center cursor-pointer justify-center gap-2 rounded-xl text-base font-bold transition",
                                    o.classe,
                                    ativo ? "ring-4 ring-[#0b0b5e]/50" : disponivel !== null && "opacity-50",
                                )}
                            >
                                {ativo && <Check className="size-5" />}
                                {o.rotulo}
                            </button>
                        );
                    })}
                </div>
                {erros.disponivel && <p role="alert" className="text-sm text-red-600">{erros.disponivel}</p>}
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#e8edf8] p-4 text-[15px] leading-snug">
                <Info className="size-5 shrink-0 text-[#0d1f33]" />
                <p>
                    {disponivel === true
                        ? "O usuário volta a poder reservar esta sala"
                        : "O usuário perde o acesso de reservar esta sala"}
                </p>
            </div>

            {erroGeral && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erroGeral}</p>}

            <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={onCancelar} disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer border border-[#2a2275] bg-white text-base font-semibold text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-60">
                    Cancelar
                </button>
                <button type="submit" disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60">
                    {enviando ? "Salvando..." : "Salvar alterações"}
                </button>
            </div>
        </form>
    );
}

export function ModalAlterarSala({ open, onOpenChange, salas, role }: Props) {
    const [saving, setSaving] = useState(false);

    if (role !== "WEG") return null;

    function closeDialog() {
        if (saving) return;
        onOpenChange(false);
    }

    return (
        <Dialog open={open} onOpenChange={(aberto) => !aberto && closeDialog()}>
            <DialogContent
                showCloseButton={false}
                className="rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-8"
            >
                <button
                    type="button"
                    onClick={closeDialog}
                    disabled={saving}
                    aria-label="Fechar formulário"
                    className="absolute right-6 top-6 flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full text-[#073780] transition hover:opacity-70 disabled:opacity-50 sm:right-[22px] sm:top-[26px]"
                >
                    <CircleX
                        className="h-[30px] w-[30px]"
                        strokeWidth={2.4}
                    />
                </button>

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Alterar Sala</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">WEG - Salas</DialogDescription>

                <Formulario
                    salas={salas}
                    onCancelar={closeDialog}
                    onSucesso={() => onOpenChange(false)}
                    enviando={saving}
                    setEnviando={setSaving}
                />
            </DialogContent>
        </Dialog>
    );
}
