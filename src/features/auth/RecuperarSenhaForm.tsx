"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Campo, classeCampo } from "@/components/form/Campo";
import { pedirCodigo, redefinirComCodigo, verificarCodigo } from "./api";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { Botao } from "@/components/base/Botao";
import { BotaoLink } from "@/components/base/BotaoLink";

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

                <Botao
                    type="submit"
                    carregando={enviando}
                    textoCarregando="Verificando..."
                    className="mt-2 w-full h-11"
                >
                    Confirmar código
                </Botao>

                <div className="flex flex-col items-start gap-1">
                    <BotaoLink disabled={enviando} onClick={() => { setErro(undefined); setCodigo(""); setEtapa("email"); }} className="text-base font-medium text-[#0000A5]">
                        Reenviar código
                    </BotaoLink>
                    <BotaoLink onClick={onVoltar} className="text-base font-medium text-[#0000A5]">
                        Voltar para o login
                    </BotaoLink>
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

            <Botao
                type="submit"
                carregando={enviando}
                textoCarregando="Enviando..."
                className="mt-2 w-full h-11"
            >
                Enviar código
            </Botao>

            <BotaoLink onClick={onVoltar} className="mt-1 inline-block text-base font-medium text-[#0000A5]">
                Voltar para o login
            </BotaoLink>
        </form>
    );
}
