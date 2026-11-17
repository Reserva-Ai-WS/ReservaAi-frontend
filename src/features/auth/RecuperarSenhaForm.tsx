"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Campo, classeCampo } from "@/components/form/Campo";
import { pedirCodigo, redefinirComCodigo, verificarCodigo } from "./api";
import { ResetPasswordForm } from "./ResetPasswordForm";

type Etapa = "email" | "codigo" | "senha";

interface Props {
    onConcluido: () => void;
    onVoltar: () => void;
}

// "Forgot my password": e-mail -> code received by e-mail -> new password (ResetPasswordForm).
export function RecuperarSenhaForm({ onConcluido, onVoltar }: Props) {
    const [etapa, setEtapa] = useState<Etapa>("email");
    const [username, setUsername] = useState("");
    const [codigo, setCodigo] = useState("");
    const [erro, setErro] = useState<string | undefined>();
    const [enviando, setEnviando] = useState(false);

    async function enviarEmail(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!username.trim()) {
            setErro("Informe o e-mail ou a identificação de usuário.");
            return;
        }
        setErro(undefined);
        setEnviando(true);
        try {
            const r = await pedirCodigo(username.trim());
            if (!r.ok) {
                setErro(r.mensagem || "Não foi possível enviar o código.");
                return;
            }
            toast.success("Se a conta existir, enviamos um código para o e-mail cadastrado.");
            setEtapa("codigo");
        } catch {
            setErro("Não foi possível enviar o código.");
        } finally {
            setEnviando(false);
        }
    }

    async function enviarCodigo(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!/^\d{6}$/.test(codigo)) {
            setErro("Digite o código de 6 números.");
            return;
        }
        setErro(undefined);
        setEnviando(true);
        try {
            const r = await verificarCodigo(username.trim(), codigo);
            if (!r.ok) {
                setErro(r.mensagem || "Código inválido ou expirado.");
                return;
            }
            setEtapa("senha");
        } catch {
            setErro("Não foi possível verificar o código.");
        } finally {
            setEnviando(false);
        }
    }

    if (etapa === "senha") {
        return (
            <ResetPasswordForm
                aviso="Código confirmado. Crie a sua nova senha."
                enviar={(novaSenha) => redefinirComCodigo(username.trim(), codigo, novaSenha)}
                onSucesso={() => {
                    toast.success("Senha redefinida! Entre com a nova senha.");
                    onConcluido();
                }}
                onVoltar={onVoltar}
            />
        );
    }

    if (etapa === "codigo") {
        return (
            <form onSubmit={enviarCodigo} noValidate className="mt-8 space-y-5">
                <p className="text-base text-[#151520]">Enviamos um código de 6 números para o seu e-mail. Ele vale por 10 minutos.</p>

                <Campo id="codigo" rotulo="Código:" erro={erro}>
                    <Input
                        id="codigo" name="codigo" inputMode="numeric" maxLength={6} autoComplete="one-time-code"
                        placeholder="000000" value={codigo} disabled={enviando}
                        onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
                        aria-invalid={!!erro} aria-describedby={erro ? "codigo-erro" : undefined}
                        className={classeCampo(erro)}
                    />
                </Campo>

                <Button disabled={enviando} className="mt-2 h-11 w-full rounded-lg bg-[#003078] text-base text-white hover:bg-[#0a2757] cursor-pointer">
                    {enviando ? "Verificando..." : "Confirmar código"}
                </Button>

                <div className="flex flex-col items-start gap-1">
                    <button type="button" disabled={enviando} onClick={() => { setErro(undefined); setCodigo(""); setEtapa("email"); }} className="cursor-pointer text-base font-medium text-[#0000A5] underline">
                        Reenviar código
                    </button>
                    <button type="button" onClick={onVoltar} className="cursor-pointer text-base font-medium text-[#0000A5] underline">
                        Voltar para o login
                    </button>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={enviarEmail} noValidate className="mt-8 space-y-5">
            <p className="text-base text-[#151520]">Informe o seu e-mail ou identificação de usuário para receber um código de recuperação.</p>

            <Campo id="recuperar-usuario" rotulo="Identificação de Usuário ou E-mail:" erro={erro}>
                <Input
                    id="recuperar-usuario" name="username" type="text" placeholder="Digite aqui..."
                    value={username} disabled={enviando} onChange={(e) => setUsername(e.target.value)}
                    aria-invalid={!!erro} aria-describedby={erro ? "recuperar-usuario-erro" : undefined}
                    className={classeCampo(erro)}
                />
            </Campo>

            <Button disabled={enviando} className="mt-2 h-11 w-full rounded-lg bg-[#003078] text-base text-white hover:bg-[#0a2757] cursor-pointer">
                {enviando ? "Enviando..." : "Enviar código"}
            </Button>

            <button type="button" onClick={onVoltar} className="mt-1 inline-block cursor-pointer text-base font-medium text-[#0000A5] underline">
                Voltar para o login
            </button>
        </form>
    );
}
