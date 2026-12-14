"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import {useState} from "react";
import { autenticar } from "./api";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { RecuperarSenhaForm } from "./RecuperarSenhaForm";
import { AceiteTermos, useAceiteTermos } from "./AceiteTermos";
import { Botao } from "@/components/base/Botao";
import { CampoTexto } from "@/components/form/CampoTexto";
import { CampoSenha } from "@/components/form/CampoSenha";

export function LoginForm() {
    const router = useRouter();
    const [recuperando, setRecuperando] = useState(false);
    const [troca, setTroca] = useState<{ username: string; temporaryPassword: string } | null>(null);
    const { ambos: termosAceitos } = useAceiteTermos();
    const [cobrarTermos, setCobrarTermos] = useState(false);

    function entrouNoSistema() {
        router.push("/");
        router.refresh();
    }

    async function entrar(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!termosAceitos) {
            setCobrarTermos(true);
            toast.error("Para entrar, aceite os Termos de Uso e a Política de Privacidade.");
            return;
        }

        const dados = Object.fromEntries((new FormData(e.currentTarget)));

        const resultado = await autenticar(dados);

        if (resultado === "troca-senha") {
            setTroca({ username: String(dados.username), temporaryPassword: String(dados.password) });
            return;
        }

        if (resultado === "bloqueado") {
            toast.error("Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.");
            return;
        }

        if (resultado !== "ok") {
            toast.error("Não foi possível entrar! Email ou senha inválidos.");
            return;
        }

        entrouNoSistema();
    }

    if (recuperando) {
        return <RecuperarSenhaForm onConcluido={() => setRecuperando(false)} onVoltar={() => setRecuperando(false)} />;
    }

    if (troca) {
        return (
            <ResetPasswordForm
                username={troca.username}
                temporaryPassword={troca.temporaryPassword}
                onSucesso={entrouNoSistema}
                onVoltar={() => setTroca(null)}
            />
        );
    }

    return (
        <form onSubmit={entrar} className="mt-8 space-y-5">
            <CampoTexto
                id="username"
                name="username"
                rotulo="Identificação de Usuário ou E-mail:"
                tamanho="compacto"
                placeholder="Digite aqui..."
                required
            />

            <CampoSenha
                id="password"
                name="password"
                rotulo="Senha:"
                tamanho="compacto"
                placeholder="Digite aqui..."
                required
            />

            <AceiteTermos destacar={cobrarTermos} />

            <Botao type="submit" className="mt-2 w-full h-11">Acessar</Botao>

            <Link href="" onClick={(e) => { e.preventDefault(); setRecuperando(true); }} className="mt-1 inline-block text-base font-medium text-[#0000A5] underline">Esqueceu sua senha?</Link>
        </form>
    );
}