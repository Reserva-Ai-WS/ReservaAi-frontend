"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { definirPrimeiraSenha, type ResultadoPrimeiroAcesso } from "./api";
import { Botao } from "@/components/base/Botao";
import { BotaoLink } from "@/components/base/BotaoLink";
import { CampoSenha } from "@/components/form/CampoSenha";

export const SENHA_MIN = 6;
export const SENHA_MAX = 72;

export interface ErrosNovaSenha {
    senha?: string;
    repita?: string;
}

export function validarNovaSenha(senha: string, repita: string, provisoria: string): ErrosNovaSenha {
    const erros: ErrosNovaSenha = {};

    if (!senha) erros.senha = "Informe a nova senha.";
    else if (senha.length < SENHA_MIN) erros.senha = `A senha deve ter pelo menos ${SENHA_MIN} caracteres.`;
    else if (senha.length > SENHA_MAX) erros.senha = `A senha deve ter no máximo ${SENHA_MAX} caracteres.`;
    else if (senha === provisoria) erros.senha = "A nova senha deve ser diferente da senha provisória.";

    if (!repita) erros.repita = "Repita a nova senha.";
    else if (senha && repita !== senha) erros.repita = "As senhas não conferem.";

    return erros;
}

interface Props {
    /** First access: the account and the provisional password received by e-mail. */
    username?: string;
    temporaryPassword?: string;
    /** Replaces the first access call (e.g. password recovery with a code). Receives the new password. */
    enviar?: (novaSenha: string) => Promise<ResultadoPrimeiroAcesso>;
    aviso?: string;
    onSucesso: () => void;
    onVoltar: () => void;
}

export function ResetPasswordForm({ username = "", temporaryPassword = "", enviar, aviso, onSucesso, onVoltar }: Props) {
    const [senha, setSenha] = useState("");
    const [repita, setRepita] = useState("");
    const [erros, setErros] = useState<ErrosNovaSenha>({});
    const [enviando, setEnviando] = useState(false);

    async function redefinir(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const invalidos = validarNovaSenha(senha, repita, temporaryPassword);
        setErros(invalidos);
        if (Object.keys(invalidos).length) return;

        setEnviando(true);
        try {
            // Only the new password is sent (the repetition is checked here).
            const resultado = enviar
                ? await enviar(senha)
                : await definirPrimeiraSenha({ username, temporaryPassword, newPassword: senha });

            if (resultado.ok) {
                onSucesso();
                return;
            }

            if (resultado.status === 400) {
                setErros({ senha: resultado.mensagem || "A nova senha é inválida." });
            } else if (resultado.status === 401) {
                toast.error("A senha provisória não é mais válida. Entre novamente.");
                onVoltar();
            } else if (resultado.status === 409) {
                toast.error("Esta conta já tem uma senha própria. Entre normalmente.");
                onVoltar();
            } else {
                toast.error(resultado.mensagem || "Não foi possível definir a nova senha.");
            }
        } catch {
            toast.error("Não foi possível definir a nova senha.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <form onSubmit={redefinir} noValidate className="mt-8 space-y-5">
            <p className="text-base text-[#151520]">{aviso ?? "Sua senha é provisória. Crie uma nova senha para continuar."}</p>

            <CampoSenha
                id="nova-senha"
                name="novaSenha"
                rotulo="Nova Senha:"
                tamanho="compacto"
                placeholder="Digite aqui..."
                value={senha}
                disabled={enviando}
                onChange={(e) => setSenha(e.target.value)}
                erro={erros.senha}
            />

            <CampoSenha
                id="repita-senha"
                name="repitaSenha"
                rotulo="Repita a Senha:"
                tamanho="compacto"
                placeholder="Digite aqui..."
                value={repita}
                disabled={enviando}
                onChange={(e) => setRepita(e.target.value)}
                erro={erros.repita}
            />

            <Botao
                type="submit"
                carregando={enviando}
                textoCarregando="Salvando..."
                className="mt-2 w-full h-11"
            >
                Redefinir Senha
            </Botao>

            <BotaoLink onClick={onVoltar} disabled={enviando} className="mt-1 inline-block text-base font-medium text-[#0000A5]">
                Voltar para o login
            </BotaoLink>
        </form>
    );
}
