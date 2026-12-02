"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import type { WrapData } from "@/lib/wrap/types";
import { BranchProgress, shortHash } from "./primitives";
import { buildSlides } from "./slides";

const DURATION = 7000;
const HOLD_MS = 220;

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d={dir === "left" ? "M11 4 6 9l5 5" : "M7 4l5 5-5 5"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StoryPlayer({ data, onDone }: { data: WrapData; onDone: () => void }) {
  const slides = useMemo(() => buildSlides(data), [data]);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const pressStart = useRef(0);
  const last = index === slides.length - 1;
  const slide = slides[index];

  const go = useCallback(
    (delta: number) => {
      setIndex((i) => {
        const next = Math.max(0, Math.min(slides.length - 1, i + delta));
        if (next !== i) setProgress(0);
        return next;
      });
    },
    [slides.length],
  );

  // Timer: advances progress unless paused; stops on the last slide.
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (t: number) => {
      const dt = t - prev;
      prev = t;
      setProgress((p) => {
        const np = p + dt / DURATION;
        if (np >= 1) {
          if (!last) {
            setIndex((i) => i + 1);
            return 0;
          }
          return 1;
        }
        return np;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, last, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Enter" && last) onDone();
    };
    const onVis = () => document.hidden && setPaused(true);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [go, last, onDone]);

  const down = () => {
    pressStart.current = performance.now();
    setPaused(true);
  };
  const up = (delta: number) => {
    const held = performance.now() - pressStart.current > HOLD_MS;
    setPaused(false);
    if (!held) go(delta);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-ink">
      <Atmosphere palette={slide.palette} intensity={0.35} />

      <button
        onClick={() => go(-1)}
        disabled={index === 0}
        aria-label="Previous slide"
        className="glass absolute left-[calc(50%-300px)] z-20 hidden size-12 place-items-center rounded-full transition-opacity disabled:opacity-30 sm:grid"
      >
        <Arrow dir="left" />
      </button>
      <button
        onClick={() => (last ? onDone() : go(1))}
        aria-label={last ? "See your card" : "Next slide"}
        className="glass absolute right-[calc(50%-300px)] z-20 hidden size-12 place-items-center rounded-full sm:grid"
      >
        <Arrow dir="right" />
      </button>

      <section
        aria-roledescription="story"
        aria-label={`Your ${data.year} wrap, slide ${index + 1} of ${slides.length}`}
        className="relative h-full w-full overflow-hidden sm:h-[min(860px,94vh)] sm:w-[min(460px,92vw)] sm:rounded-[36px] sm:border-[0.5px] sm:border-white/20 sm:shadow-[0_40px_120px_-40px_rgba(0,0,0,0.8)]"
      >
        <Atmosphere palette={slide.palette} intensity={0.9} />

        <div className="relative z-10 space-y-3 px-5 pt-5">
          <BranchProgress count={slides.length} index={index} progress={progress} />
          <div className="flex items-center justify-between font-mono text-[12px] text-frost-dim">
            <span>commit {shortHash(`${data.user.login}-${slide.id}`)}</span>
            <span>{paused ? "paused" : data.user.login === "demo" ? "sample data" : `@${data.user.login}`}</span>
          </div>
        </div>

        {/* Tap zones: left third goes back, the rest goes forward. Hold to pause. */}
        <div className="absolute inset-0 z-10 flex pt-20">
          <button
            aria-label="Previous slide"
            className="h-full w-1/3 cursor-w-resize focus-visible:outline-none"
            onPointerDown={down}
            onPointerUp={() => up(-1)}
            onPointerLeave={() => paused && setPaused(false)}
          />
          <button
            aria-label="Next slide"
            className="h-full flex-1 cursor-e-resize focus-visible:outline-none"
            onPointerDown={down}
            onPointerUp={() => up(1)}
            onPointerLeave={() => paused && setPaused(false)}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            className="pointer-events-none absolute inset-0 px-7 pt-28 pb-10 [&_a]:pointer-events-auto"
            exit={{ opacity: 0, filter: "blur(14px)", transition: { duration: 0.3 } }}
          >
            {slide.render(data)}
          </motion.div>
        </AnimatePresence>

        {last && (
          <div className="absolute inset-x-7 bottom-10 z-20">
            <motion.button
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.6 }}
              onClick={onDone}
              className="w-full rounded-full bg-frost py-4 text-[16px] font-semibold text-ink"
            >
              See your card
            </motion.button>
          </div>
        )}
      </section>
    </div>
  );
}
