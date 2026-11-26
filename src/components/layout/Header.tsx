"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleArrowRight, CircleHelp } from "lucide-react";
import { logout } from "@/features/auth/api";

const links = [
    { href: "/minhas-reservas", label: "Minhas Reservas", roles: ["SENAI", "MANAGEMENT", "WEG"] },
    { href: "/", label: "Calendário Reservas", roles: ["SENAI", "MANAGEMENT", "WEG"] },
    { href: "/aprovacoes", label: "Gerenciar Reservas", roles: ["MANAGEMENT", "WEG"] },
    { href: "/ajuda", label: "Perguntas Frequentes", roles: ["SENAI", "MANAGEMENT", "WEG"] }
];

export function Header({ role }: { role: string }) {
    const pathname = usePathname();
    const router = useRouter();

    const  visiveis = links.filter((l) => l.roles.includes(role) && l.href !== pathname);

    async function sair() {
        if (await logout()) {
            router.push("/login");
            router.refresh();
        }
    }

    return (
        <header className="flex h-14 items-center justify-between bg-gradient-to-r from-[#0d1f33] to-[#0f2d4d] px-10 text-white">
            <Link href="/" className="flex items-center gap-2 font-semibold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/logo-light.png" alt="Logo Reserva Aí" className="h-5" />
                Reserva Aí!
            </Link>

            <nav className="flex items-center gap-14 font-medium">
                {visiveis.map((l) => (
                    <Link key={l.href} href={l.href} className="hover:opacity-80">{l.label}</Link>
                ))}

                <button onClick={sair} className="flex items-center gap-2 cursor-pointer hover:opacity-80">
                    Logout <CircleArrowRight size={20} />
                </button>
            </nav>
        </header>
    );
}