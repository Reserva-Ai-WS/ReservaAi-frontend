"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatedBackground } from "./AnimatedBackground";
import { SPLASH_STORAGE_KEY } from "./constants";

type Phase = "intro" | "lockup" | "exit" | "gone";

const LOGO_IN = 750; //   logo aparece
const LOCKUP = 1000; //   logo + nome se separam
const EXIT = 950; //      cortina sobe
const MAX_WAIT = 8000; // segurança: nunca prende o usuário (RNF-19 = 10 s)

const CLIP_START = "inset(0 0 0 0 round 0 0 0 0 / 0 0 0 0)";
const CLIP_EXIT = "inset(0 0 100% 0 round 0 0 50% 50% / 0 0 22vh 22vh)";

type Props = {
  children: ReactNode;
  ready?: boolean;
  oncePerSession?: boolean;
  name?: string;
};

export function SplashGate({
  children,
  ready = true,
  oncePerSession = true,
  name = "Reserva Aí!",
}: Props) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [introDone, setIntroDone] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const checked = useRef(false); // evita que o StrictMode (dev) leia o storage 2x
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = oncePerSession && sessionStorage.getItem(SPLASH_STORAGE_KEY) === "1";
      if (oncePerSession) sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
    } catch {

    }
    if (reduced || seen) setPhase("gone");
  }, [oncePerSession]);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase((p) => (p === "intro" ? "lockup" : p)), LOGO_IN);
    const t2 = setTimeout(() => setIntroDone(true), LOGO_IN + LOCKUP);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const loaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
    });
    Promise.all([document.fonts.ready, loaded]).then(() => alive && setPageReady(true));
    const failsafe = setTimeout(() => alive && setPageReady(true), MAX_WAIT);
    return () => {
      alive = false;
      clearTimeout(failsafe);
    };
  }, []);

  const canExit = introDone && pageReady && ready;
  const waiting = introDone && !canExit; // mostra a barrinha de carregamento

  useEffect(() => {
    if (canExit) setPhase((p) => (p === "lockup" ? "exit" : p));
  }, [canExit]);

  useEffect(() => {
    if (phase !== "exit") return;
    const t = setTimeout(() => setPhase("gone"), EXIT);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!waiting || !barRef.current) return;
    const anim = barRef.current.animate(
      [{ transform: "translateX(-100%)" }, { transform: "translateX(250%)" }],
      { duration: 1200, easing: "cubic-bezier(0.65, 0, 0.35, 1)", iterations: Infinity },
    );
    return () => anim.cancel();
  }, [waiting]);

  const visible = phase !== "gone";
  useEffect(() => {
    if (!visible) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [visible]);

  return (
    <>
      <div className="contents" inert={visible && phase !== "exit"}>
        {children}
      </div>

      {visible && (
        <div
          role="status"
          aria-live="polite"
          aria-label={`Carregando ${name}`}
          data-phase={phase}
          data-open={phase !== "intro" || undefined}
          data-waiting={waiting || undefined}
          className={[
            "group fixed inset-0 z-[9999] grid place-items-center",
            "[--ease:cubic-bezier(0.65,0,0.35,1)] [--ease-out:cubic-bezier(0.16,1,0.3,1)] [--ease-curtain:cubic-bezier(0.76,0,0.24,1)]",
            "data-[phase=exit]:pointer-events-none",
            "motion-reduce:hidden [html[data-splash=seen]_&]:hidden",
          ].join(" ")}
        >
          <div
            className="absolute inset-0 overflow-hidden transition-[clip-path] duration-[950ms] ease-(--ease-curtain)"
            style={{ clipPath: phase === "exit" ? CLIP_EXIT : CLIP_START }}
          >
            <AnimatedBackground />
          </div>

          <div
            className={[
              "relative z-10 flex items-center",
              "[transition:translate_750ms_var(--ease-curtain),scale_750ms_var(--ease-curtain),opacity_450ms_ease_150ms]",
              "group-data-[phase=exit]:-translate-y-[38vh] group-data-[phase=exit]:scale-90 group-data-[phase=exit]:opacity-0",
            ].join(" ")}
          >
            <div
              className={[
                "relative w-[clamp(6rem,10.5vw,9.5rem)] shrink-0 max-[380px]:w-18",
                "transition-[opacity,translate,scale,filter] delay-[120ms] duration-[750ms] ease-(--ease-out)",
                "starting:translate-y-3 starting:scale-[0.86] starting:opacity-0 starting:blur-[6px]",
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className={[
                  "absolute inset-px rounded-[9%/16%]",
                  "bg-[linear-gradient(105deg,transparent_30%,rgba(190,222,235,0.85)_50%,transparent_70%)] bg-size-[300%_100%]",
                  "bg-position-[-30%_0] starting:bg-position-[130%_0]",
                  "transition-[background-position] delay-[650ms] duration-[1200ms] ease-in-out",
                ].join(" ")}
              />
              <Image
                src="/images/logo-reserva-ai.png"
                alt=""
                width={640}
                height={367}
                priority
                className="relative block h-auto w-full"
              />
            </div>

            <div
              className={[
                "grid grid-cols-[0fr] ml-0",
                "transition-[grid-template-columns,margin-left] duration-1000 ease-(--ease)",
                "group-data-open:grid-cols-[1fr] group-data-open:ml-[clamp(1rem,2.2vw,1.9rem)] max-[380px]:group-data-open:ml-3",
              ].join(" ")}
            >
              <div className="min-w-0 overflow-hidden">
                <p
                  className={[
                    "m-0 py-[0.12em] whitespace-nowrap text-white",
                    "font-[family-name:var(--font-poppins)] font-bold leading-[1.1] tracking-[-0.015em]",
                    "text-[clamp(2.1rem,4.4vw,3.75rem)] max-[380px]:text-[1.75rem]",
                    "-translate-x-[40%] opacity-0",
                    "[transition:translate_950ms_var(--ease)_80ms,opacity_500ms_ease_200ms]",
                    "group-data-open:translate-x-0 group-data-open:opacity-100",
                  ].join(" ")}
                >
                  {name}
                </p>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className={[
              "absolute left-1/2 top-[calc(50%+clamp(3.5rem,7vw,5.5rem))] z-10 h-[3px] w-[clamp(7rem,14vw,10rem)] -translate-x-1/2",
              "overflow-hidden rounded-full bg-white/15",
              "opacity-0 transition-opacity duration-300",
              "group-data-waiting:opacity-100 group-data-waiting:delay-[350ms] group-data-[phase=exit]:opacity-0",
            ].join(" ")}
          >
            <span ref={barRef} className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-white" />
          </div>
        </div>
      )}
    </>
  );
}
