import { cookies } from "next/headers";
import { MinhasReservas } from "@/features/reservas/MinhasReservas";
import { buscarMinhasReservas } from "@/features/reservas/buscarMinhasReservas";

export default async function MinhasReservasPage() {
    const token = (await cookies()).get("token")?.value; // use o mesmo cookie/sessão que o apiFetch usa
    const { reservas, erro } = await buscarMinhasReservas(token);

    return <MinhasReservas reservas={reservas} erro={erro} />;
}
