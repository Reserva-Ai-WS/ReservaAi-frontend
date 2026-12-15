"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleArrowRight, LoaderCircle, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { logout } from "@/features/auth/api";
import { cn } from "@/lib/utils";

const TEMPO_MINIMO_SAIDA_MS = 700;

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const links = [
    { href: "/minhas-reservas", label: "Minhas Reservas", roles: ["SENAI", "MANAGEMENT", "WEG"] },
    { href: "/", label: "Calendário Reservas", roles: ["SENAI", "MANAGEMENT", "WEG"] },
    { href: "/aprovacoes", label: "Gerenciar Reservas", roles: ["MANAGEMENT", "WEG"] },
    { href: "/ajuda", label: "Perguntas Frequentes", roles: ["SENAI", "MANAGEMENT", "WEG"] }
];

export function Header({ role }: { role: string }) {
    const pathname = usePathname();
    const router = useRouter();
    const [menuAberto, setMenuAberto] = useState(false);
    const [saindo, setSaindo] = useState(false);
    const [rotaAtual, setRotaAtual] = useState(pathname);

    if (rotaAtual !== pathname) {
        setRotaAtual(pathname);
        setMenuAberto(false);
    }

    useEffect(() => {
        if (!menuAberto) return;
        const aoTeclar = (evento: KeyboardEvent) => {
            if (evento.key === "Escape") setMenuAberto(false);
        };
        document.addEventListener("keydown", aoTeclar);
        return () => document.removeEventListener("keydown", aoTeclar);
    }, [menuAberto]);

    const visiveis = links.filter((l) => l.roles.includes(role) && l.href !== pathname);

    async function sair() {
        if (saindo) return;
        setSaindo(true);
        setMenuAberto(false);

        const [saiu] = await Promise.all([logout(), esperar(TEMPO_MINIMO_SAIDA_MS)]);

        if (saiu) {
            router.replace("/login");
            router.refresh();
            return;
        }

        setSaindo(false);
        toast.error("Não foi possível sair. Tente novamente.");
    }

    return (
        <header className="relative z-40 flex h-14 shrink-0 items-center justify-between bg-gradient-to-r from-[#0d1f33] to-[#0f2d4d] px-4 text-white sm:px-6 lg:px-10">
            <Link href="/" className="logo-link flex items-center gap-2 font-semibold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/logo-light.png" alt="Logo Reserva Aí" className="logo-animada h-5" />
                Reserva Aí!
            </Link>

            <button
                type="button"
                aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                aria-expanded={menuAberto}
                aria-controls="menu-principal"
                onClick={() => setMenuAberto((aberto) => !aberto)}
                className="-mr-2 grid size-10 cursor-pointer place-items-center rounded-lg transition-colors hover:bg-white/10 lg:hidden"
            >
                {menuAberto ? <X size={22} /> : <Menu size={22} />}
            </button>

            {menuAberto && (
                <div
                    aria-hidden="true"
                    onClick={() => setMenuAberto(false)}
                    className="menu-fundo fixed inset-x-0 top-14 bottom-0 bg-black/30 lg:hidden"
                />
            )}

            <nav
                id="menu-principal"
                className={cn(
                    "menu-celular absolute inset-x-0 top-full flex-col gap-1 border-t border-white/10 bg-gradient-to-r from-[#0d1f33] to-[#0f2d4d] px-4 pt-2 pb-4 font-medium shadow-lg sm:px-6",
                    "lg:static lg:flex lg:flex-row lg:items-center lg:gap-14 lg:border-0 lg:bg-none lg:p-0 lg:shadow-none",
                    menuAberto ? "flex" : "hidden"
                )}
            >
                {visiveis.map((l) => (
                    <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setMenuAberto(false)}
                        className="rounded-lg px-3 py-3 transition-colors hover:bg-white/10 lg:p-0 lg:hover:bg-transparent lg:hover:opacity-80"
                    >
                        {l.label}
                    </Link>
                ))}

                <button
                    onClick={sair}
                    disabled={saindo}
                    aria-busy={saindo}
                    className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg border-t border-white/10 px-3 pt-4 pb-3 text-left hover:opacity-80 disabled:cursor-wait disabled:opacity-70 lg:mt-0 lg:border-0 lg:p-0"
                >
                    Logout
                    {saindo ? <LoaderCircle size={20} className="animate-spin" /> : <CircleArrowRight size={20} />}
                </button>
            </nav>

            {saindo && (
                <div role="status" aria-live="polite" className="tela-saida">
                    <div className="tela-saida-conteudo">
                        <span className="tela-saida-logo">
                            <span className="tela-saida-onda" />
                            <span className="tela-saida-onda" />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/images/logo-light.png" alt="" />
                        </span>
                        <p className="tela-saida-titulo">Até logo!</p>
                        <p className="tela-saida-texto">
                            Saindo da sua conta
                            <span className="tela-saida-pontos" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                            </span>
                        </p>
                    </div>
                </div>
            )}
        </header>
    );
}
