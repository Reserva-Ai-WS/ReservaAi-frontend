import {Calendario} from "@/features/calendario/Calendario";

export default function Home() {
    return (
        <div className="grid h-full gap-6 lg:grid-cols-[1fr_450px]">
            <Calendario reservas={[""]} />
            <aside className="min-h-0 overflow-y-auto">{/* painéis */}</aside>
        </div>
    );
};