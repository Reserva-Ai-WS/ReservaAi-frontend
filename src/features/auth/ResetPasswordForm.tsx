"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { definirPrimeiraSenha, type ResultadoPrimeiroAcesso } from "./api";
import { Botao } from "@/components/base/Botao";
import { BotaoLink } from "@/components/base/BotaoLink";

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

const CAMPO = "h-11 rounded-lg border-[#4b3f8a] bg-[#f6f5fb] px-4 placeholder:text-[#979797]";
const CAMPO_COM_ERRO = "h-11 rounded-lg border-red-600 bg-red-50 px-4 placeholder:text-[#979797]";

export function ResetPasswordForm({ username = "", temporaryPassword = "", enviar, aviso, onSucesso, onVoltar }: Props) {
    const [senha, setSenha] = useState("");
    const [repita, setRepita] = useState("");
    const [mostrar1, setMostrar1] = useState(false);
    const [mostrar2, setMostrar2] = useState(false);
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

            <div className="space-y-2">
                <label htmlFor="nova-senha" className="block text-base font-semibold text-[#151520]">Nova Senha:</label>

                <div className="relative">
                    <Input
                        id="nova-senha" name="novaSenha" type={mostrar1 ? "text" : "password"}
                        placeholder="Digite aqui..." value={senha} disabled={enviando}
                        onChange={(e) => setSenha(e.target.value)}
                        aria-invalid={!!erros.senha} aria-describedby={erros.senha ? "nova-senha-erro" : undefined}
                        className={erros.senha ? CAMPO_COM_ERRO : CAMPO}
                    />
                    <button type="button" onClick={() => setMostrar1(!mostrar1)} aria-label={mostrar1 ? "Ocultar senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#4b3f8a]">
                        {mostrar1 ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>
                {erros.senha && <p id="nova-senha-erro" role="alert" className="text-sm text-red-600">{erros.senha}</p>}
            </div>

            <div className="space-y-2">
                <label htmlFor="repita-senha" className="block text-base font-semibold text-[#151520]">Repita a Senha:</label>

                <div className="relative">
                    <Input
                        id="repita-senha" name="repitaSenha" type={mostrar2 ? "text" : "password"}
                        placeholder="Digite aqui..." value={repita} disabled={enviando}
                        onChange={(e) => setRepita(e.target.value)}
                        aria-invalid={!!erros.repita} aria-describedby={erros.repita ? "repita-senha-erro" : undefined}
                        className={erros.repita ? CAMPO_COM_ERRO : CAMPO}
                    />
                    <button type="button" onClick={() => setMostrar2(!mostrar2)} aria-label={mostrar2 ? "Ocultar senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#4b3f8a]">
                        {mostrar2 ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>
                {erros.repita && <p id="repita-senha-erro" role="alert" className="text-sm text-red-600">{erros.repita}</p>}
            </div>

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
