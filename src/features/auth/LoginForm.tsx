"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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
        <form onSubmit={entrar} className="space-y-4">
            <Input name="username" type="text" placeholder="E-mail" required />
            <Input name="password" type="password" placeholder="Senha" required />
            <Button className="w-full">Entrar</Button>
        </form>
    );
}