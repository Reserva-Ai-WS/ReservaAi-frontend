"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {Label} from "radix-ui";
import Link from "next/link";

export function LoginForm() {
    const router = useRouter();

    async function entrar(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const dados = Object.fromEntries((new FormData(e.currentTarget)));

        const res = await fetch("/api/auth/login", {
            method: "POST",
            body: JSON.stringify(dados),
        });

        if (!res.ok) {
            toast.error("Não foi possível entrar! Email ou senha inválidos.");
            return;
        }

        router.push("/");
        router.refresh();
    }

    return (
        <form onSubmit={entrar} className="mt-8 space-y-5">
            <div className="space-y-2">
                <label htmlFor="username" className="block text-base font-semibold text-[#151520]">Identificação de Usuário ou E-mail:</label>
                <Input id="username" name="username" type="text" placeholder="Digite aqui..." required className="h-11 rounded-lg border-[#4b3f8a] bg-[#f6f5fb] px-4 placeholder:text-[#979797]" />
            </div>

            <div className="space-y-2">
                <label htmlFor="password" className="block text-base font-semibold text-[#151520]">Senha:</label>
                <Input id="password" name="password" type="password" placeholder="Digite aqui..." required className="h-11 rounded-lg border-[#4b3f8a] bg-[#f6f5fb] px-4 placeholder:text-[#979797]" />
            </div>

            <Button className="mt-2 h-11 w-full rounded-lg bg-[#003078] text-base text-white hover:bg-[#0a2757] cursor-pointer">Acessar</Button>

            <Link href="" className="mt-1 inline-block text-base font-medium text-[#0000A5] underline">Esqueceu sua senha?</Link>
        </form>
    );
}