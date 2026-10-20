"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { SPLASH_STORAGE_KEY } from "./constants";

type Phase = "intro" | "lockup" | "exit" | "gone";

const LOGO_IN = 750;
const LOCKUP = 1750;
const EXIT = 950;
const MAX_WAIT = 8000;

const BACKGROUND = [
    "radial-gradient(120% 90% at 50% 50%, transparent 40%, rgba(5, 18, 32, 0.6))",
    "radial-gradient(circle 20vmax at 50vmax 42vmax, rgba(156, 182, 190, 0.2), transparent)",
    "radial-gradient(circle 37.5vmax at calc(100% - 25.5vmax) calc(100% - 5.5vmax), rgba(10, 31, 92, 0.9), transparent)",
    "radial-gradient(circle 37.5vmax at 45.5vmax calc(100% - 1.5vmax), rgba(44, 81, 117, 0.9), transparent)",
    "radial-gradient(circle 30vmax at calc(100% - 6vmax) 18vmax, rgba(78, 120, 141, 0.55), transparent)",
    "radial-gradient(circle 37.5vmax at 17.5vmax 7.5vmax, rgba(31, 64, 102, 0.9), transparent)",
    "#0d273e",
].join(", ");

export function SplashGate({children}: {children: ReactNode}) {
    const [phase, setPhase] = useState<Phase>("intro");

    useEffect(() => {
        let seen = false;
        try {
            seen = sessionStorage.getItem(SPLASH_STORAGE_KEY) === "1";
        } catch {}

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (seen || reduced) {
            const skip = setTimeout(() => setPhase("gone"), 0);
            return () => clearTimeout(skip);
        }

        const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
        const pageLoaded = new Promise((resolve) => {
            if (document.readyState === "complete") resolve(null);
            else window.addEventListener("load", resolve, { once: true });
        });

        let alive = true;
        const lockup = setTimeout(() => setPhase("lockup"), LOGO_IN);

        Promise.race([
            Promise.all([wait(LOCKUP), pageLoaded, document.fonts.ready]),
            wait(MAX_WAIT),
        ]).then(() => alive && setPhase("exit"));

        return () => {
            alive = false;
            clearTimeout(lockup);
        };
    }, []);

    useEffect(() => {
        if (phase !== "exit") return;
        const t = setTimeout(() => {
            setPhase("gone");
            try {
                sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
            } catch {}
        }, EXIT);
        return () => clearTimeout(t);
    }, [phase]);

    const visible = phase !== "gone";
    useEffect(() => {
        if (!visible) return;
        document.documentElement.style.overflow = "hidden";
        return () => {
            document.documentElement.style.overflow = "";
        };
    }, [visible]);

    return (
        <>
            <div className="contents" inert={phase === "intro" || phase === "lockup"}>
              {children}
            </div>

            {visible && (
                <div
                    role="status"
                    aria-label="Carregando Reserva Aí!"
                    data-phase={phase}
                    data-open={phase !== "intro" || undefined}
                    className="group fixed inset-0 z-[9999] grid place-items-center data-[phase=exit]:pointer-events-none motion-reduce:hidden [html[data-splash=seen]_&]:hidden"
                >
                    <div
                        className="absolute inset-0 transition-[clip-path] duration-[950ms] ease-[cubic-bezier(0.76,0,0.24,1)]"
                        style={{
                            background: BACKGROUND,
                            clipPath:
                                phase === "exit"
                                    ? "inset(0 0 100% 0 round 0 0 50% 50% / 0 0 22vh 22vh)"
                                    : "inset(0 0 0 0 round 0 0 0 0 / 0 0 0 0)",
                        }}
                    />

                    <div className="relative flex items-center transition-all duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] group-data-[phase=exit]:-translate-y-[38vh] group-data-[phase=exit]:scale-90 group-data-[phase=exit]:opacity-0">
                        <div className="relative w-[clamp(5rem,10.5vw,9.5rem)] shrink-0 transition-all delay-[120ms] duration-[750ms] ease-[cubic-bezier(0.16,1,0.3,1)] starting:translate-y-3 starting:scale-[0.86] starting:opacity-0 starting:blur-[6px]">
                            <span className="absolute inset-px rounded-[9%/16%] bg-[linear-gradient(105deg,transparent_30%,rgba(190,222,235,0.85)_50%,transparent_70%)] bg-size-[300%_100%] bg-position-[-30%_0] transition-[background-position] delay-[650ms] duration-[1200ms] ease-in-out starting:bg-position-[130%_0]" />
                            <Image
                                src="/images/logo-reserva-ai.png"
                                alt=""
                                width={640}
                                height={367}
                                priority
                                unoptimized
                                className="relative h-auto w-full"
                            />
                        </div>

                        <div className="grid grid-cols-[0fr] transition-all duration-1000 ease-[cubic-bezier(0.65,0,0.35,1)] group-data-open:ml-[clamp(1rem,2.2vw,1.9rem)] group-data-open:grid-cols-[1fr]">
                            <p className="min-w-0 overflow-hidden py-[0.12em] font-[family-name:var(--font-poppins)] text-[clamp(1.9rem,4.4vw,3.75rem)] leading-[1.1] font-bold tracking-[-0.015em] whitespace-nowrap text-white">
                                <span className="inline-block -translate-x-[40%] opacity-0 transition-all delay-100 duration-[950ms] ease-[cubic-bezier(0.65,0,0.35,1)] group-data-open:translate-x-0 group-data-open:opacity-100">
                                    Reserva Aí!
                                </span>
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
