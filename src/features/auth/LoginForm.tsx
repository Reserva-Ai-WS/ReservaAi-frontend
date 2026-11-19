"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import {useState} from "react";
import { autenticar } from "./api";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { RecuperarSenhaForm } from "./RecuperarSenhaForm";

export function LoginForm() {
    const router = useRouter();
    const [mostrar, setMostrar] = useState(false);
    const [recuperando, setRecuperando] = useState(false);
    const [troca, setTroca] = useState<{ username: string; temporaryPassword: string } | null>(null);

    function entrouNoSistema() {
        router.push("/");
        router.refresh();
    }

    async function entrar(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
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
            <div className="space-y-2">
                <label htmlFor="username" className="block text-base font-semibold text-[#151520]">Identificação de Usuário ou E-mail:</label>
                <Input id="username" name="username" type="text" placeholder="Digite aqui..." required className="h-11 rounded-lg border-[#4b3f8a] bg-[#f6f5fb] px-4 placeholder:text-[#979797]" />
            </div>

            <div className="space-y-2">
                <label htmlFor="password" className="block text-base font-semibold text-[#151520]">Senha:</label>

                <div className="relative">
                    <Input id="password" name="password" type={mostrar ? "text" : "password"} placeholder="Digite aqui..." required className="h-11 rounded-lg border-[#4b3f8a] bg-[#f6f5fb] px-4 placeholder:text-[#979797]" />
                    <button type="button" onClick={() => setMostrar(!mostrar)} aria-label={mostrar ? "Ocultar senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#4b3f8a]">
                        {mostrar ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>
            </div>

            <Button className="mt-2 h-11 w-full rounded-lg bg-[#003078] text-base text-white hover:bg-[#0a2757] cursor-pointer">Acessar</Button>

            <Link href="" onClick={(e) => { e.preventDefault(); setRecuperando(true); }} className="mt-1 inline-block text-base font-medium text-[#0000A5] underline">Esqueceu sua senha?</Link>
        </form>
    );
}