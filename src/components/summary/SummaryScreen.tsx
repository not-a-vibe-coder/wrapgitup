"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Atmosphere, PALETTES, type PaletteName } from "@/components/Atmosphere";
import type { WrapData } from "@/lib/wrap/types";
import { CARD_H, CARD_W, cardStats, SummaryCard, type CardStyle } from "./SummaryCard";

/** Scales the fixed-size card down to whatever width is available. */
function ScaledCard({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / CARD_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full" style={{ height: CARD_H * scale }}>
      <div style={{ width: CARD_W, transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
    </div>
  );
}

const STYLES: { id: CardStyle; label: string }[] = [
  { id: "aurora", label: "Aurora" },
  { id: "log", label: "Git log" },
];
const SWATCHES: PaletteName[] = ["dusk", "tide", "ember", "mint"];

export function SummaryScreen({ data, onReplay }: { data: WrapData; onReplay: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CardStyle>("aurora");
  const [palette, setPalette] = useState<PaletteName>("dusk");
  const [showPrivate, setShowPrivate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const hasPrivateRepos = data.repos.some((r) => r.private);

  async function save() {
    if (!card.current) return;
    setSaving(true);
    setStatus(null);
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(card.current, { pixelRatio: 1080 / CARD_W, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `wrapgitup-${data.user.login}-${data.year}.png`;
      a.click();
      setStatus("Image saved.");
    } catch {
      setStatus("Couldn't save the image. Try again, or take a screenshot of the card.");
    } finally {
      setSaving(false);
    }
  }

  function shareOnX() {
    const s = cardStats(data);
    const text = data.includesPrivate
      ? `${data.commits.total.toLocaleString("en-US")} commits in ${data.year}, ${s.privatePct}% of them in private repos. Unwrapped mine with wrapgitup.`
      : `${data.commits.total.toLocaleString("en-US")} commits in ${data.year}. Unwrapped mine with wrapgitup.`;
    const url = `${window.location.origin}/wrap/${encodeURIComponent(data.user.login)}`;
    window.open(
      `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <Atmosphere palette={palette} intensity={0.35} fixed />
      <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-10 px-5 py-10 lg:flex-row lg:items-center lg:justify-center lg:gap-16 lg:py-0 lg:min-h-screen">
        <div className="w-full max-w-[420px]">
          <ScaledCard>
            <SummaryCard ref={card} data={data} style={style} palette={palette} showPrivate={showPrivate} />
          </ScaledCard>
        </div>

        <div className="w-full max-w-[360px] space-y-7">
          <div>
            <h1 className="text-4xl font-bold tracking-[-0.03em]">Your card</h1>
            <p className="mt-2 text-frost-dim">
              {data.user.login === "demo"
                ? "This card uses sample data. Unwrap your own from the home page."
                : "Pick a look, then save it or post it."}
            </p>
          </div>

          <fieldset>
            <legend className="mb-2.5 text-sm text-frost-dim">Style</legend>
            <div className="glass inline-flex rounded-full p-1">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStyle(s.id)}
                  aria-pressed={style === s.id}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    style === s.id ? "bg-frost text-ink" : "text-frost-dim hover:text-frost"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-sm text-frost-dim">Colour</legend>
            <div className="flex gap-3">
              {SWATCHES.map((p) => (
                <button
                  key={p}
                  onClick={() => setPalette(p)}
                  aria-label={`${p} colours`}
                  aria-pressed={palette === p}
                  className={`size-9 rounded-full transition-transform ${
                    palette === p ? "scale-110 ring-2 ring-frost ring-offset-2 ring-offset-ink" : "hover:scale-105"
                  }`}
                  style={{ background: `conic-gradient(${PALETTES[p].join(",")},${PALETTES[p][0]})` }}
                />
              ))}
            </div>
          </fieldset>

          {hasPrivateRepos && (
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span>
                <span className="block font-medium">Show private repo names</span>
                <span className="block text-sm text-frost-dim">Off by default. Names stay frosted on your card.</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={showPrivate}
                onChange={(e) => setShowPrivate(e.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="relative h-7 w-12 shrink-0 rounded-full bg-white/15 transition-colors peer-checked:bg-frost peer-focus-visible:outline-2 peer-focus-visible:outline-cyan after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-frost after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-ink"
              />
            </label>
          )}

          <div className="flex gap-3">
            <button
              onClick={save}
              disabled={saving}
              className="flex-1 rounded-full bg-frost py-3.5 font-semibold text-ink transition-opacity disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save image"}
            </button>
            <button onClick={shareOnX} className="glass flex-1 rounded-full py-3.5 font-semibold">
              Post on X
            </button>
          </div>
          {status && (
            <p role="status" className="text-sm text-frost-dim">
              {status}
            </p>
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-frost-dim">
            <button onClick={onReplay} className="hover:text-frost">
              Replay the story
            </button>
            {!data.includesPrivate && (
              <a href="/api/github/login" className="hover:text-frost">
                Add private repos
              </a>
            )}
            <Link href="/" className="hover:text-frost">
              Unwrap someone else
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
