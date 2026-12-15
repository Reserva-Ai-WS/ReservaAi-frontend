import { BarraNavegacao } from "@/components/layout/BarraNavegacao";
import { Header } from "@/components/layout/Header";
import { SessaoExpira } from "@/features/auth/SessaoExpira";
import { expiracaoDoToken } from "@/lib/auth/sessao";
import {cookies} from "next/headers";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
    const jar = await cookies();
    const role = jar.get("role")?.value ?? "SENAI";
    const token = jar.get("token")?.value;
    const expiraEm = token ? expiracaoDoToken(token) : null;

    return (
        <div className="flex h-dvh flex-col">
            <BarraNavegacao />
            <SessaoExpira expiraEm={expiraEm} />
            <Header role={role} />
            <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-10 lg:py-6">{children}</main>
        </div>
    );
}
