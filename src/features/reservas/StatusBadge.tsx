import type { StatusReserva } from "./types";
import { STATUS_INFO } from "./utils";

export function StatusBadge({ status }: { status: StatusReserva }) {
    const { label, classe } = STATUS_INFO[status];
    return (
        <span className={`inline-flex h-6 items-center rounded-full px-2.5 p-4 text-xs font-medium ${classe}`}>
            {label}
        </span>
    );
}
