"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

/** Content starts frosted and clears into focus — the core wrapgitup motion. */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(18px)", y: 14, scale: 0.98 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({ to, delay = 0, duration = 1.6 }: { to: number; delay?: number; duration?: number }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    const c = animate(0, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [to, delay, duration, reduce]);
  return <>{v.toLocaleString("en-US")}</>;
}

/** The slide's teaser line: small and quiet, sits above the reveal. */
export function Lead({ children, delay = 0.1 }: { children: ReactNode; delay?: number }) {
  return (
    <Reveal delay={delay}>
      <p className="max-w-[18ch] text-[clamp(1.5rem,6.4vw,2rem)] leading-[1.1] font-semibold tracking-[-0.02em]">
        {children}
      </p>
    </Reveal>
  );
}

/** Giant glass numerals. */
export function GlassFigure({ children, size = "xl" }: { children: ReactNode; size?: "lg" | "xl" }) {
  const cls =
    size === "xl"
      ? "text-[clamp(5.5rem,28vw,9.5rem)] tracking-[-0.06em]"
      : "text-[clamp(4rem,20vw,7rem)] tracking-[-0.05em]";
  return <div className={`glass-type leading-[0.85] font-bold tabular-nums ${cls}`}>{children}</div>;
}

/** Short, stable fake hash per slide so the progress reads like a git log. */
export function shortHash(seed: string) {
  let h = 5381;
  for (const c of seed) h = (h * 33) ^ c.charCodeAt(0);
  return (h >>> 0).toString(16).padStart(7, "0").slice(0, 7);
}

/** Story progress drawn as a branch: one commit node per slide. */
export function BranchProgress({ count, index, progress }: { count: number; index: number; progress: number }) {
  return (
    <div className="relative flex h-4 items-center" aria-hidden>
      <div className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 bg-white/20" />
      <div
        className="absolute left-1.5 top-1/2 h-px -translate-y-1/2 bg-frost transition-[width] duration-100 ease-linear"
        style={{ width: `calc((100% - 12px) * ${Math.min(1, (index + progress) / (count - 1))})` }}
      />
      <div className="relative flex w-full justify-between">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className={`block size-3 rounded-full border transition-all duration-300 ${
              i < index
                ? "border-frost bg-frost"
                : i === index
                  ? "border-frost bg-ink shadow-[0_0_0_4px_rgba(241,238,255,0.18)]"
                  : "border-white/30 bg-ink"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
