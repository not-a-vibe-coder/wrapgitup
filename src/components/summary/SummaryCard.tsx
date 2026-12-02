"use client";

import { forwardRef, type ReactNode } from "react";
import { Atmosphere, type PaletteName } from "@/components/Atmosphere";
import type { Repo, WrapData } from "@/lib/wrap/types";
import { shortHash } from "@/components/story/primitives";

export type CardStyle = "aurora" | "log";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const argmax = (xs: number[]) => xs.reduce((b, v, i) => (v > xs[b] ? i : b), 0);
const hour = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;

export function cardStats(d: WrapData) {
  return {
    privatePct: d.commits.total ? Math.round((d.commits.private / d.commits.total) * 100) : 0,
    month: MONTHS[argmax(d.months)],
    day: DAYS[argmax(d.weekdays)],
    hour: hour(argmax(d.hours)),
    topRepo: d.repos[0] as Repo | undefined,
  };
}

function RepoName({ repo, show }: { repo: Repo; show: boolean }) {
  const hidden = repo.private && !show;
  return (
    <span className={hidden ? "blur-[5px] select-none" : ""} aria-label={hidden ? "Private repo, name hidden" : undefined}>
      {repo.owner}/{repo.name}
    </span>
  );
}

function Tile({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`glass rounded-[20px] p-3.5 ${className}`}>
      <div className="font-mono text-[10px] text-frost-dim">{label}</div>
      <div className="mt-1 text-[22px] leading-none font-bold tracking-[-0.03em]">{children}</div>
    </div>
  );
}

function AuroraCard({ d, showPrivate }: { d: WrapData; showPrivate: boolean }) {
  const s = cardStats(d);
  return (
    <div className="relative flex h-full flex-col gap-3 p-5">
      <header className="flex items-start justify-between">
        <div>
          <div className="text-[17px] font-semibold tracking-tight">{d.user.name}</div>
          <div className="font-mono text-[11px] text-frost-dim">@{d.user.login}</div>
        </div>
        <div className="glass-type text-[44px] leading-[0.8] font-bold tracking-[-0.05em]">{d.year}</div>
      </header>

      <div className="glass-strong rounded-[24px] p-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] text-frost-dim">commits</span>
          {d.includesPrivate && (
            <span className="rounded-full border-[0.5px] border-white/30 px-2 py-0.5 font-mono text-[10px]">
              {s.privatePct}% private
            </span>
          )}
        </div>
        <div className="glass-type mt-1 text-[68px] leading-[0.85] font-bold tracking-[-0.05em] tabular-nums">
          {d.commits.total.toLocaleString("en-US")}
        </div>
        {d.lines && (
          <div className="mt-2 font-mono text-[12px]">
            <span className="text-add">+{d.lines.added.toLocaleString("en-US")}</span>{" "}
            <span className="text-del">&minus;{d.lines.removed.toLocaleString("en-US")}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Tile label="longest streak">{d.streak.days} days</Tile>
        <Tile label="best month">{s.month}</Tile>
        <Tile label="best day">{s.day.slice(0, 3)}</Tile>
        {d.hours.some((h) => h > 0) ? (
          <Tile label="peak hour">{s.hour}</Tile>
        ) : (
          <Tile label="active days">{d.activeDays}</Tile>
        )}
      </div>

      {d.languages.length > 0 && (
        <div className="glass rounded-[20px] p-3.5">
          <div className="flex h-2 overflow-hidden rounded-full">
            {d.languages.map((l) => (
              <div key={l.name} style={{ width: `${l.pct}%`, background: l.color }} />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
            {d.languages.slice(0, 4).map((l) => (
              <span key={l.name} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: l.color }} />
                {l.name} <span className="font-mono text-[10px] text-frost-dim">{l.pct}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto flex items-end justify-between gap-3">
        {s.topRepo ? (
          <div className="min-w-0">
            <div className="font-mono text-[10px] text-frost-dim">most commits</div>
            <div className="truncate font-mono text-[12px]">
              <RepoName repo={s.topRepo} show={showPrivate} />
            </div>
          </div>
        ) : (
          <span />
        )}
        <span className="shrink-0 text-[13px] font-bold tracking-tight">wrapgitup</span>
      </div>
    </div>
  );
}

function LogCard({ d, showPrivate }: { d: WrapData; showPrivate: boolean }) {
  const s = cardStats(d);
  const top = d.languages[0];
  const bar = (pct: number) => "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
  const row = (k: string, v: ReactNode) => (
    <div className="flex justify-between gap-4">
      <span className="text-frost-dim">{k}</span>
      <span className="text-right">{v}</span>
    </div>
  );
  return (
    <div className="relative flex h-full flex-col p-4">
      <div className="flex h-full flex-col rounded-[24px] bg-ink/80 p-5 font-mono text-[12.5px] leading-[1.7] [font-variant-ligatures:none] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div>
          <span className="text-amber">commit {shortHash(`${d.user.login}-${d.year}`)}</span>{" "}
          <span className="text-cyan">(HEAD -&gt; {d.year})</span>
        </div>
        <div>Author: {d.user.name} &lt;@{d.user.login}&gt;</div>
        <div className="whitespace-pre">{`Date:   Jan 1 - Dec 31, ${d.year}`}</div>
        <div className="mt-4 pl-6 font-display text-[30px] leading-[1] font-bold tracking-[-0.03em] text-frost">
          wrap up {d.year}
        </div>

        <div className="mt-6 space-y-0.5">
          {row("commits", d.commits.total.toLocaleString("en-US"))}
          {d.includesPrivate && row("private", `${s.privatePct}%`)}
          {row("streak", `${d.streak.days} days`)}
          {row("best month", s.month)}
          {row("best day", s.day)}
          {d.hours.some((h) => h > 0) ? row("peak hour", s.hour) : row("active days", d.activeDays)}
          {d.lines &&
            row(
              "diff",
              <>
                <span className="text-add">+{d.lines.added.toLocaleString("en-US")}</span>{" "}
                <span className="text-del">&minus;{d.lines.removed.toLocaleString("en-US")}</span>
              </>,
            )}
          {row("stars", d.stars.toLocaleString("en-US"))}
        </div>

        <div className="mt-5">
          {d.languages.slice(0, 3).map((l) => (
            <div key={l.name} className="flex gap-3">
              <span className="w-24 truncate">{l.name}</span>
              <span style={{ color: l.color }}>{bar(l.pct)}</span>
              <span className="text-frost-dim">{l.pct}%</span>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0 truncate text-frost-dim">
            {s.topRepo ? (
              <>
                top: <RepoName repo={s.topRepo} show={showPrivate} />
              </>
            ) : top ? (
              `top: ${top.name}`
            ) : null}
          </div>
          <span className="shrink-0 font-display text-[13px] font-bold text-frost">wrapgitup</span>
        </div>
      </div>
    </div>
  );
}

export const CARD_W = 420;
export const CARD_H = 525;

/** The shareable card. Laid out at a fixed 420×525 (4:5) so every export is identical; scale it to fit with ScaledCard. */
export const SummaryCard = forwardRef<
  HTMLDivElement,
  { data: WrapData; style: CardStyle; palette: PaletteName; showPrivate: boolean }
>(function SummaryCard({ data, style, palette, showPrivate }, ref) {
  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[32px] bg-ink text-frost"
      style={{ width: CARD_W, height: CARD_H, fontFamily: "var(--font-display)" }}
    >
      <Atmosphere palette={palette} intensity={style === "log" ? 0.7 : 0.95} />
      {style === "aurora" ? <AuroraCard d={data} showPrivate={showPrivate} /> : <LogCard d={data} showPrivate={showPrivate} />}
    </div>
  );
});
