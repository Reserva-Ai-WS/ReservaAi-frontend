import { Header } from "@/components/layout/Header";
import {cookies} from "next/headers";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
    const role = (await cookies()).get("role")?.value ?? "SENAI";

    return (
        <div className="flex h-screen flex-col">
            <Header role={role} />
            <main className="min-h-0 flex-1 overflow-y-auto px-10 py-6">{children}</main>
        </div>
    );
}