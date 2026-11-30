import type { StatusReserva } from "./types";
import { STATUS_INFO } from "./utils";
import { Selo } from "@/components/base/Selo";

export function StatusBadge({ status }: { status: StatusReserva }) {
    const { label, classe } = STATUS_INFO[status];
    return (
        <Selo formato="pilula" className={`p-4 font-medium ${classe}`}>
            {label}
        </Selo>
    );
}
