"use client";

import { useEffect, useMemo, useRef } from "react";

const WEEKS = 53;
const DAYS = 7;

/** Deterministic pseudo-random so server and client render the same grid. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const LEVELS = [
  "rgba(241,238,255,0.05)",
  "rgba(124,92,255,0.45)",
  "rgba(124,92,255,0.75)",
  "rgba(255,95,162,0.85)",
  "rgba(255,181,71,0.95)",
];

/**
 * A contribution graph under frosted glass. A clear window follows the pointer
 * (or drifts on its own when idle), revealing the private activity beneath.
 */
export function FrostGraph() {
  const wrap = useRef<HTMLDivElement>(null);

  const cells = useMemo(() => {
    const rand = seeded(2026);
    return Array.from({ length: WEEKS * DAYS }, (_, i) => {
      const week = Math.floor(i / DAYS);
      const season = 0.5 + 0.5 * Math.sin((week / WEEKS) * Math.PI * 2.4 + 1);
      const r = rand() * (0.55 + season * 0.6);
      return r > 0.92 ? 4 : r > 0.75 ? 3 : r > 0.55 ? 2 : r > 0.3 ? 1 : 0;
    });
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let pointer: { x: number; y: number } | null = null;
    let pos = { x: 0.2, y: 0.5 };
    const start = performance.now();

    const set = (x: number, y: number) => {
      el.style.setProperty("--x", `${x * 100}%`);
      el.style.setProperty("--y", `${y * 100}%`);
    };

    const tick = (t: number) => {
      const target = pointer ?? {
        x: 0.5 + 0.38 * Math.sin((t - start) / 2600),
        y: 0.5 + 0.3 * Math.sin((t - start) / 1700),
      };
      pos = { x: pos.x + (target.x - pos.x) * 0.12, y: pos.y + (target.y - pos.y) * 0.12 };
      set(pos.x, pos.y);
      raf = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };
    const leave = () => (pointer = null);

    if (reduce) {
      set(0.62, 0.5);
    } else {
      raf = requestAnimationFrame(tick);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className="relative w-full select-none overflow-hidden rounded-[28px] p-4 sm:p-6"
      style={{ ["--x" as string]: "50%", ["--y" as string]: "50%" }}
      aria-label="A contribution graph under frosted glass. The clear patch shows activity from private repos."
      role="img"
    >
      <div
        className="grid gap-[3px] sm:gap-1"
        style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))`, gridAutoFlow: "column", gridTemplateRows: `repeat(${DAYS}, auto)` }}
      >
        {cells.map((lvl, i) => (
          <div
            key={i}
            className="aspect-square rounded-[3px]"
            style={{
              background: LEVELS[lvl],
              boxShadow: lvl >= 3 ? `0 0 12px ${LEVELS[lvl]}` : undefined,
            }}
          />
        ))}
      </div>

      {/* The frost. A soft hole at --x/--y lets the graph through. */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[28px]"
        style={{
          background: "rgba(241,238,255,0.07)",
          backdropFilter: "blur(10px) saturate(130%)",
          WebkitBackdropFilter: "blur(10px) saturate(130%)",
          border: "0.5px solid rgba(255,255,255,0.18)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.3)",
          maskImage:
            "radial-gradient(circle clamp(70px, 14vw, 150px) at var(--x) var(--y), transparent 0%, transparent 55%, #000 100%)",
          WebkitMaskImage:
            "radial-gradient(circle clamp(70px, 14vw, 150px) at var(--x) var(--y), transparent 0%, transparent 55%, #000 100%)",
        }}
      />
    </div>
  );
}
