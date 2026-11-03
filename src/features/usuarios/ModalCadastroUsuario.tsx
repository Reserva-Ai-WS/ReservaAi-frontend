"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { ChevronDown, CircleX, Info } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { lerProblema, mensagemDe } from "@/lib/problem";
import type { NovoUsuario, Role } from "./types";
import { ROLES, ROTULO_ROLE, errosDoProblema, validar, type CampoUsuario, type ErrosUsuario } from "./utils";

const VAZIO: NovoUsuario = { name: "", registration: "", email: "", role: "", password: "" };

const campo = (erro?: string) =>
    `h-12 w-full rounded-xl border px-4 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
        erro
            ? "border-red-600 bg-red-50 focus:ring-red-300"
            : "border-[#2a2275] bg-[#f6f5fc] focus:ring-[#0b3a78]/40"
    }`;

function Campo({ id, rotulo, erro, dica, children }: {
    id: string; rotulo: string; erro?: string; dica?: string; children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <label htmlFor={id} className="block text-base font-semibold text-[#151520]">{rotulo}</label>
            {children}
            {erro ? (
                <p id={`${id}-erro`} role="alert" className="text-sm text-red-600">{erro}</p>
            ) : (
                dica && <p className="text-sm text-[#151520]">{dica}</p>
            )}
        </div>
    );
}

function Formulario({ onCancelar, onSucesso }: { onCancelar: () => void; onSucesso: () => void }) {
    const [valores, setValores] = useState<NovoUsuario>(VAZIO);
    const [erros, setErros] = useState<ErrosUsuario>({});
    const [erroGeral, setErroGeral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    function alterar(nome: CampoUsuario, valor: string) {
        setValores((v) => ({ ...v, [nome]: valor }));
        setErros((e) => ({ ...e, [nome]: undefined })); // limpa o erro ao editar o campo
    }

    const props = (nome: CampoUsuario) => ({
        id: nome,
        value: valores[nome],
        disabled: enviando,
        "aria-invalid": !!erros[nome],
        "aria-describedby": erros[nome] ? `${nome}-erro` : undefined,
    });

    async function enviar(e: FormEvent) {
        e.preventDefault();
        setErroGeral(null);

        const invalidos = validar(valores);
        if (Object.keys(invalidos).length) {
            setErros(invalidos);
            return;
        }

        setEnviando(true);
        try {
            const res = await fetch("/api/usuarios", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...valores,
                    name: valores.name.trim(),
                    registration: valores.registration.trim(),
                    email: valores.email.trim()
                }),
            });

            if (res.ok) {
                toast.success("Usuário cadastrado com sucesso.");
                onSucesso();
                return;
            }

            const problema = await lerProblema(res); // RFC 7807 (400 e 409)
            const porCampo = errosDoProblema(problema);
            if (Object.keys(porCampo).length) setErros(porCampo);
            else setErroGeral(mensagemDe(problema, "Não foi possível cadastrar o usuário."));
        } catch {
            setErroGeral("Não foi possível conectar ao servidor. Tente novamente em instantes.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={enviar} noValidate className="mt-6 space-y-5">
            <Campo id="name" rotulo="Nome completo" erro={erros.name}>
                <input {...props("name")} onChange={(e) => alterar("name", e.target.value)}
                       placeholder="Ex.: Maria da Silva" autoComplete="off" className={campo(erros.name)} />
            </Campo>

            <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="registration" rotulo="Número de cadastro" erro={erros.registration}>
                    <input {...props("registration")} onChange={(e) => alterar("registration", e.target.value.replace(/\D/g, "").slice(0, 5))}
                           inputMode="numeric"
                           maxLength={5}
                           pattern="\d{5}"
                           placeholder="00000" autoComplete="off" className={campo(erros.registration)} />
                </Campo>

                <Campo id="role" rotulo="Perfil" erro={erros.role}>
                    <div className="relative">
                        <select {...props("role")} onChange={(e) => alterar("role", e.target.value as Role)}
                                className={`${campo(erros.role)} cursor-pointer appearance-none pr-11 ${valores.role ? "" : "text-slate-400"}`}>
                            <option value="" disabled>Selecione</option>
                            {ROLES.map((r) => (
                                <option key={r} value={r} className="text-[#151520]">{ROTULO_ROLE[r]}</option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2" />
                    </div>
                </Campo>
            </div>

            <Campo id="email" rotulo="E-mail" erro={erros.email} dica="Será usado para o login e para redefinição de senha">
                <input {...props("email")} onChange={(e) => alterar("email", e.target.value)}
                       type="email" placeholder="nome@weg.net" autoComplete="off" className={campo(erros.email)} />
            </Campo>

            <Campo id="password" rotulo="Senha provisória" erro={erros.password}>
                <input {...props("password")} onChange={(e) => alterar("password", e.target.value)}
                       type="password" placeholder="Defina uma senha inicial" autoComplete="new-password"
                       className={campo(erros.password)} />
            </Campo>

            <div className="flex items-start gap-3 rounded-xl bg-[#e8edf8] p-4 text-[15px] leading-snug">
                <Info className="mt-0.5 size-5 shrink-0 text-[#0d1f33]" />
                <p>
                    O usuário terá acesso ao sistema conforme o <b>perfil</b> escolhido.<br />
                    Todos os campos são obrigatórios
                </p>
            </div>

            {erroGeral && (
                <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erroGeral}</p>
            )}

            <div className="grid grid-cols-2 gap-4">
                <button type="button" onClick={onCancelar} disabled={enviando}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed border border-[#2a2275] bg-white text-base font-semibold text-[#0b0b5e] hover:bg-slate-50 disabled:opacity-60">
                    Cancelar
                </button>
                <button type="submit" disabled={enviando || !valores.role}
                        className="h-12 rounded-xl cursor-pointer disabled:cursor-not-allowed bg-[#0b3a78] text-base font-semibold text-white hover:bg-[#09305f] disabled:opacity-60">
                    {enviando ? "Salvando..." : "Salvar alterações"}
                </button>
            </div>
        </form>
    );
}

export function ModalCadastroUsuario({ aberto, onFechar, onCadastrado }: {
    aberto: boolean; onFechar: () => void; onCadastrado: () => void;
}) {
    return (
        <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
            <DialogContent
                showCloseButton={false}
                className="max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 text-[#151520] ring-1 ring-black/10 sm:max-w-xl sm:p-10"
            >
                <DialogClose asChild>
                    <button type="button" aria-label="Fechar"
                            className="absolute cursor-pointer right-5 top-5 rounded-full text-[#0b0b5e] hover:opacity-70">
                        <CircleX className="size-9" />
                    </button>
                </DialogClose>

                <DialogTitle className="text-3xl font-bold text-[#0b0b5e] sm:text-4xl">Cadastrar usuário</DialogTitle>
                <DialogDescription className="text-base text-[#151520]">Administrador - Usuários</DialogDescription>

                <Formulario onCancelar={onFechar} onSucesso={onCadastrado} />
            </DialogContent>
        </Dialog>
    );
}
