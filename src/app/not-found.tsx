import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const PRIMARY = "#2563eb";

const RESERVADOS = [1, 3, 5, 9, 11, 13];
const PERDIDO = 7;

function AgendaIlustracao() {
    return (
        <svg
            viewBox="0 0 320 200"
            className="w-full max-w-sm text-foreground"
            role="img"
            aria-label="Agenda com um horário que não foi encontrado"
        >
            <rect x="20" y="20" width="280" height="160" rx="16" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
            <rect x="80" y="12" width="10" height="20" rx="5" fill={PRIMARY} />
            <rect x="230" y="12" width="10" height="20" rx="5" fill={PRIMARY} />
            <text x="40" y="52" fill="currentColor" fontSize="14" fontWeight="600">
                Sala 404
            </text>
            <line x1="36" y1="60" x2="284" y2="60"
                  stroke="currentColor" strokeOpacity="0.25" />

            {Array.from({ length: 15 }).map((_, i) => {
                const x = 36 + (i % 5) * 52;
                const y = 70 + Math.floor(i / 5) * 38;

                if (i === PERDIDO) {
                    return (
                        <g key={i} className="animate-pulse">
                            <rect x={x} y={y} width="42" height="26" rx="8"
                                  fill={PRIMARY} fillOpacity="0.1"
                                  stroke={PRIMARY} strokeWidth="2" strokeDasharray="4 3" />
                            <text x={x + 21} y={y + 19} textAnchor="middle"
                                  fill={PRIMARY} fontSize="16" fontWeight="700">?</text>
                        </g>
                    );
                }

                return RESERVADOS.includes(i) ? (
                    <rect key={i} x={x} y={y} width="42" height="26" rx="8"
                          fill={PRIMARY} fillOpacity="0.3" />
                ) : (
                    <rect key={i} x={x} y={y} width="42" height="26" rx="8"
                          fill="currentColor" fillOpacity="0.08" />
                );
            })}
        </svg>
    );
}

export default function NotFound() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">

            <AgendaIlustracao />

            <div className="space-y-3">
                <p className="text-sm font-semibold tracking-widest text-primary">
                    ERRO 404
                </p>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    Opa! Essa sala não está na agenda
                </h1>
                <p className="mx-auto max-w-md text-muted-foreground">
                    A página que você procura não existe, mudou de lugar ou alguém já
                    reservou antes de você. Vamos voltar e achar um horário livre?
                </p>
            </div>

            <Button asChild size="lg">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Voltar para o início
                </Link>
            </Button>
        </main>
    );
}