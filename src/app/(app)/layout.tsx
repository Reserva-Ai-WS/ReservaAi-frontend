import { Header } from "@/components/layout/Header";
import {cookies} from "next/headers";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
    const role = (await cookies()).get("role")?.value ?? "SENAI";

    return (
        <>
            <Header role={role}/>
            <main className="p-20">{children}</main>
        </>
    );
}