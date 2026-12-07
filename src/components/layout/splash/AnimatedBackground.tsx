"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type Blob = {
  color: string;
  size: string; // largura/altura
  pos: CSSProperties; // top/left/right/bottom
  opacity: number;
  duration: number; // ms
  dx: string;
  dy: string;
  scale: number;
};

const BLOBS: Blob[] = [
  { color: "#1f4066", size: "75vmax", pos: { top: "-30vmax", left: "-20vmax" }, opacity: 0.9, duration: 22000, dx: "24vmax", dy: "16vmax", scale: 1.18 },
  { color: "#4e788d", size: "60vmax", pos: { top: "-12vmax", right: "-24vmax" }, opacity: 0.55, duration: 26000, dx: "-26vmax", dy: "20vmax", scale: 0.9 },
  { color: "#2c5175", size: "75vmax", pos: { bottom: "-36vmax", left: "8vmax" }, opacity: 0.9, duration: 24000, dx: "20vmax", dy: "-22vmax", scale: 1.12 },
  { color: "#0a1f5c", size: "75vmax", pos: { bottom: "-32vmax", right: "-12vmax" }, opacity: 0.9, duration: 30000, dx: "-18vmax", dy: "-14vmax", scale: 1.2 },
  { color: "#9cb6be", size: "40vmax", pos: { top: "22vmax", left: "30vmax" }, opacity: 0.2, duration: 34000, dx: "-14vmax", dy: "12vmax", scale: 1.3 },
];

export function AnimatedBackground({ className = "" }: { className?: string }) {
  const refs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const anims = refs.current.map((el, i) => {
      const b = BLOBS[i];
      return el?.animate(
        [
          { transform: "translate3d(0, 0, 0) scale(1)" },
          { transform: `translate3d(${b.dx}, ${b.dy}, 0) scale(${b.scale})` },
        ],
        { duration: b.duration, easing: "ease-in-out", iterations: Infinity, direction: "alternate" },
      );
    });
    return () => anims.forEach((a) => a?.cancel());
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 isolate overflow-hidden bg-[#0d273e] ${className}`}
    >
      {BLOBS.map((b, i) => (
        <span
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="absolute rounded-full will-change-transform"
          style={{
            ...b.pos,
            width: b.size,
            height: b.size,
            opacity: b.opacity,
            background: `radial-gradient(closest-side, ${b.color} 0%, transparent 100%)`,
          }}
        />
      ))}

      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_40%,rgba(5,18,32,0.6)_100%)]" />
    </div>
  );
}
