"use client";

import type { ReactNode } from "react";
import type { PaletteName } from "@/components/Atmosphere";
import type { WrapData } from "@/lib/wrap/types";
import { CountUp, GlassFigure, Lead, Reveal } from "./primitives";

export type Slide = {
  id: string;
  palette: PaletteName;
  render: (d: WrapData) => ReactNode;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const argmax = (xs: number[]) => xs.reduce((best, v, i) => (v > xs[best] ? i : best), 0);
const firstName = (d: WrapData) => d.user.name.split(" ")[0];

function hourLabel(h: number) {
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${ampm}`;
}

function hourPersona(h: number) {
  if (h >= 22 || h < 5) return { name: "Night shipper", line: "The repo was quiet. You weren't." };
  if (h < 10) return { name: "Early committer", line: "Shipping before the standup." };
  if (h < 17) return { name: "Daylight builder", line: "Steady work, office hours." };
  return { name: "Evening grinder", line: "The day job ends. The real work starts." };
}

function Body({ children }: { children: ReactNode }) {
  return <div className="flex h-full flex-col justify-between">{children}</div>;
}

function Sub({ children, delay = 1.2 }: { children: ReactNode; delay?: number }) {
  return (
    <Reveal delay={delay}>
      <p className="max-w-[26ch] text-lg leading-snug text-frost-dim">{children}</p>
    </Reveal>
  );
}

function Mono({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono text-[13px] text-frost-dim ${className}`}>{children}</span>;
}

function Avatar({ d }: { d: WrapData }) {
  return (
    <div className="glass relative grid size-24 place-items-center overflow-hidden rounded-[30px] text-4xl font-bold">
      <span aria-hidden>{d.user.name[0]?.toUpperCase()}</span>
      {d.user.avatarUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={d.user.avatarUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
    </div>
  );
}

const intro: Slide = {
  id: "intro",
  palette: "dusk",
  render: (d) => (
    <Body>
      <Reveal delay={0.1}>
        <Mono>
          $ git log --author={d.user.login} --since={d.year}-01-01
        </Mono>
      </Reveal>
      <div className="space-y-6">
        <Reveal delay={0.4}>
          <Avatar d={d} />
        </Reveal>
        <Reveal delay={0.8}>
          <h2 className="text-[clamp(3.5rem,17vw,5.5rem)] leading-[0.88] font-bold tracking-[-0.05em]">
            Hey, {firstName(d)}.
          </h2>
        </Reveal>
        <Sub delay={1.3}>
          {d.user.login === "demo"
            ? "This is a sample wrap with made-up numbers, so you can see how it works."
            : d.includesPrivate
              ? "Your whole year is here, private repos included. Let's clear the frost."
              : "Here's your public year. Let's clear the frost."}
        </Sub>
      </div>
    </Body>
  ),
};

const commits: Slide = {
  id: "commits",
  palette: "tide",
  render: (d) => (
    <Body>
      <Lead>You pushed a lot of code this year.</Lead>
      <div className="space-y-4">
        <Reveal delay={0.9}>
          <Mono>total commits</Mono>
          <GlassFigure>
            <CountUp to={d.commits.total} delay={0.9} />
          </GlassFigure>
        </Reveal>
        <Sub delay={1.8}>
          That&rsquo;s {(d.commits.total / 365).toFixed(1)} a day, across {d.activeDays} active days.
        </Sub>
      </div>
    </Body>
  ),
};

const privateSplit: Slide = {
  id: "private",
  palette: "night",
  render: (d) => {
    const pct = Math.round((d.commits.private / d.commits.total) * 100);
    return (
      <Body>
        <Lead>Most of it happened where nobody could see.</Lead>
        <div className="space-y-6">
          <Reveal delay={0.9}>
            <GlassFigure>
              <CountUp to={pct} delay={0.9} />%
            </GlassFigure>
            <p className="mt-3 text-lg text-frost-dim">of your commits were in private repos.</p>
          </Reveal>
          <Reveal delay={1.5}>
            <div className="flex h-14 overflow-hidden rounded-2xl border-[0.5px] border-white/25">
              <div
                className="glass-strong flex items-center px-4 font-mono text-[13px]"
                style={{ width: `${pct}%`, background: "repeating-linear-gradient(135deg, rgba(255,255,255,.14) 0 6px, rgba(255,255,255,.06) 6px 12px)" }}
              >
                {d.commits.private.toLocaleString()} private
              </div>
              <div className="flex flex-1 items-center justify-end bg-frost/90 px-4 font-mono text-[13px] text-ink">
                {d.commits.public.toLocaleString()} public
              </div>
            </div>
          </Reveal>
        </div>
      </Body>
    );
  },
};

const locked: Slide = {
  id: "locked",
  palette: "night",
  render: () => (
    <Body>
      <Lead>There&rsquo;s more behind the frost.</Lead>
      <div className="space-y-5">
        <Reveal delay={0.8}>
          <div className="glass-strong relative overflow-hidden rounded-3xl p-6">
            <div className="space-y-3 blur-[6px]" aria-hidden>
              <div className="text-6xl font-bold">71%</div>
              <div className="font-mono text-sm">+184,220 &minus;61,904</div>
              <div className="font-mono text-sm">acme-labs/core-api</div>
            </div>
            <div className="absolute inset-0 grid place-items-center">
              <span className="rounded-full bg-ink/70 px-4 py-2 font-mono text-[13px]">private repos not connected</span>
            </div>
          </div>
        </Reveal>
        <Sub delay={1.3}>
          Connect GitHub and your private commits, lines shipped and top work repos join the story.
        </Sub>
        <Reveal delay={1.6}>
          <a
            href="/api/github/login"
            onClick={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            className="relative z-20 inline-flex rounded-full bg-frost px-5 py-3 text-[15px] font-semibold text-ink"
          >
            Connect GitHub to include private repos
          </a>
        </Reveal>
      </div>
    </Body>
  ),
};

const streak: Slide = {
  id: "streak",
  palette: "ember",
  render: (d) => (
    <Body>
      <Lead>You kept showing up.</Lead>
      <div className="space-y-5">
        <Reveal delay={0.9}>
          <div className="flex items-end gap-4">
            <GlassFigure>
              <CountUp to={d.streak.days} delay={0.9} duration={1.2} />
            </GlassFigure>
            <p className="pb-3 text-xl leading-tight font-semibold">
              days
              <br />
              in a row
            </p>
          </div>
        </Reveal>
        <Reveal delay={1.4}>
          <div className="flex flex-wrap gap-1.5" aria-hidden>
            {Array.from({ length: Math.min(d.streak.days, 42) }, (_, i) => (
              <span
                key={i}
                className="size-4 rounded-[4px] bg-frost"
                style={{ opacity: 0.35 + 0.65 * (i / Math.max(1, Math.min(d.streak.days, 42) - 1)) }}
              />
            ))}
          </div>
        </Reveal>
        <Reveal delay={1.8}>
          <Mono>
            {d.streak.start} to {d.streak.end}
          </Mono>
        </Reveal>
      </div>
    </Body>
  ),
};

const bestMonth: Slide = {
  id: "month",
  palette: "orchid",
  render: (d) => {
    const m = argmax(d.months);
    const max = d.months[m] || 1;
    return (
      <Body>
        <Lead>Every year has a peak. Yours was</Lead>
        <div className="space-y-6">
          <Reveal delay={0.9}>
            <h2 className="text-[clamp(3.25rem,16vw,5rem)] leading-[0.9] font-bold tracking-[-0.05em]">{MONTHS[m]}</h2>
            <p className="mt-2 text-lg text-frost-dim">{d.months[m].toLocaleString()} commits in one month.</p>
          </Reveal>
          <Reveal delay={1.3}>
            <div className="flex h-36 items-end gap-1.5" aria-hidden>
              {d.months.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={`w-full rounded-lg ${i === m ? "bg-frost shadow-[0_0_24px_rgba(241,238,255,0.6)]" : "glass"}`}
                    style={{ height: `${Math.max(6, (v / max) * 112)}px` }}
                  />
                  <span className={`font-mono text-[10px] ${i === m ? "text-frost" : "text-frost-faint"}`}>
                    {MONTHS[i][0]}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </Body>
    );
  },
};

const weekday: Slide = {
  id: "weekday",
  palette: "mint",
  render: (d) => {
    const w = argmax(d.weekdays);
    const max = d.weekdays[w] || 1;
    return (
      <Body>
        <Lead>One day of the week kept winning.</Lead>
        <div className="space-y-6">
          <Reveal delay={0.9}>
            <h2 className="text-[clamp(3rem,15vw,4.75rem)] leading-[0.9] font-bold tracking-[-0.05em]">{WEEKDAYS[w]}s</h2>
            <p className="mt-2 text-lg text-frost-dim">
              {d.weekdays[w].toLocaleString()} commits landed on a {WEEKDAYS[w]}.
            </p>
          </Reveal>
          <Reveal delay={1.3}>
            <div className="flex h-32 items-end gap-2" aria-hidden>
              {d.weekdays.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={`w-full rounded-full ${i === w ? "bg-frost shadow-[0_0_24px_rgba(241,238,255,0.6)]" : "glass"}`}
                    style={{ height: `${Math.max(10, (v / max) * 100)}px` }}
                  />
                  <span className={`font-mono text-[11px] ${i === w ? "text-frost" : "text-frost-faint"}`}>
                    {WEEKDAYS[i].slice(0, 2)}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </Body>
    );
  },
};

const hours: Slide = {
  id: "hours",
  palette: "night",
  render: (d) => {
    const h = argmax(d.hours);
    const max = d.hours[h] || 1;
    const persona = hourPersona(h);
    return (
      <Body>
        <Lead>And you had a favourite hour.</Lead>
        <div className="space-y-5">
          <Reveal delay={0.9} className="flex justify-center">
            <svg viewBox="-110 -110 220 220" className="size-56" aria-hidden>
              <circle r="52" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.22)" strokeWidth="0.5" />
              {d.hours.map((v, i) => {
                const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
                const len = 8 + (v / max) * 40;
                return (
                  <line
                    key={i}
                    x1={Math.cos(a) * 58}
                    y1={Math.sin(a) * 58}
                    x2={Math.cos(a) * (58 + len)}
                    y2={Math.sin(a) * (58 + len)}
                    stroke={i === h ? "#f1eeff" : "rgba(241,238,255,0.35)"}
                    strokeWidth={i === h ? 5 : 3}
                    strokeLinecap="round"
                  />
                );
              })}
              <text textAnchor="middle" y="8" fill="#f1eeff" fontSize="22" fontWeight="700" fontFamily="var(--font-display)">
                {hourLabel(h)}
              </text>
            </svg>
          </Reveal>
          <Reveal delay={1.4}>
            <h2 className="text-[clamp(2.5rem,12vw,3.75rem)] leading-[0.95] font-bold tracking-[-0.04em]">{persona.name}</h2>
            <p className="mt-2 text-lg text-frost-dim">
              Peak at {hourLabel(h)}. {persona.line}
            </p>
          </Reveal>
        </div>
      </Body>
    );
  },
};

const diff: Slide = {
  id: "lines",
  palette: "tide",
  render: (d) => {
    if (!d.lines) return null;
    return (
      <Body>
        <Lead>Here&rsquo;s the diff on your whole year.</Lead>
        <div className="space-y-4">
          <Reveal delay={0.9}>
            <div className="font-mono text-[clamp(2.4rem,11vw,3.5rem)] leading-none font-bold tracking-[-0.04em] text-add">
              +<CountUp to={d.lines.added} delay={0.9} />
            </div>
          </Reveal>
          <Reveal delay={1.3}>
            <div className="font-mono text-[clamp(2.4rem,11vw,3.5rem)] leading-none font-bold tracking-[-0.04em] text-del">
              &minus;<CountUp to={d.lines.removed} delay={1.3} />
            </div>
          </Reveal>
          {d.prs && (
            <Sub delay={1.9}>
              Plus {d.prs.merged} pull requests merged and {d.prs.reviewed} reviews given.
            </Sub>
          )}
        </div>
      </Body>
    );
  },
};

const repos: Slide = {
  id: "repos",
  palette: "ember",
  render: (d) => {
    const priv = d.repos.filter((r) => r.private).length;
    return (
      <Body>
        <Lead>
          {priv > 0 ? `${priv} of your top ${d.repos.length} repos are private.` : "Where you spent your year."}
        </Lead>
        <ol className="space-y-2.5">
          {d.repos.map((r, i) => (
            <Reveal key={r.name} delay={0.8 + i * 0.18}>
              <li className="glass flex items-center gap-3 rounded-2xl px-4 py-3">
                <span className="w-4 font-mono text-[13px] text-frost-faint">{i + 1}</span>
                <span className={`min-w-0 flex-1 truncate font-mono text-[14px] ${r.private ? "blur-[5px] select-none" : ""}`}>
                  {r.owner}/{r.name}
                </span>
                {r.private && (
                  <span className="rounded-full border-[0.5px] border-white/30 px-2 py-0.5 font-mono text-[11px] text-frost-dim">
                    private
                  </span>
                )}
                <span className="font-mono text-[13px] tabular-nums">{r.commits.toLocaleString()}</span>
              </li>
            </Reveal>
          ))}
        </ol>
      </Body>
    );
  },
};

const languages: Slide = {
  id: "languages",
  palette: "orchid",
  render: (d) => (
    <Body>
      <Lead>You spoke a few languages fluently.</Lead>
      <div className="space-y-6">
        <Reveal delay={0.9}>
          <Mono>top language</Mono>
          <h2 className="text-[clamp(3rem,15vw,4.75rem)] leading-[0.9] font-bold tracking-[-0.05em]">{d.languages[0].name}</h2>
        </Reveal>
        <Reveal delay={1.3}>
          <div className="flex h-3 overflow-hidden rounded-full" aria-hidden>
            {d.languages.map((l) => (
              <div key={l.name} style={{ width: `${l.pct}%`, background: l.color }} />
            ))}
          </div>
          <ul className="mt-4 space-y-2">
            {d.languages.map((l) => (
              <li key={l.name} className="flex items-center gap-3">
                <span className="size-2.5 rounded-full" style={{ background: l.color }} />
                <span className="flex-1 text-[17px] font-medium">{l.name}</span>
                <span className="font-mono text-[13px] text-frost-dim">{l.pct}%</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Body>
  ),
};

const stars: Slide = {
  id: "stars",
  palette: "dusk",
  render: (d) => (
    <Body>
      <Lead>Other developers noticed.</Lead>
      <div className="space-y-3">
        <Reveal delay={0.9}>
          <Mono>stars earned</Mono>
          <GlassFigure>
            <CountUp to={d.stars} delay={0.9} duration={1.2} />
          </GlassFigure>
        </Reveal>
        <Sub delay={1.6}>Every one of them is someone who found your work useful.</Sub>
      </div>
    </Body>
  ),
};

const outro: Slide = {
  id: "outro",
  palette: "dusk",
  render: (d) => (
    <div className="flex h-full flex-col justify-between pb-20">
      <Reveal delay={0.1}>
        <Mono>$ git commit -m &quot;wrap up {d.year}&quot;</Mono>
      </Reveal>
      <div className="space-y-5">
        <Reveal delay={0.5}>
          <h2 className="text-[clamp(3.5rem,17vw,5.5rem)] leading-[0.88] font-bold tracking-[-0.05em]">
            That&rsquo;s a wrap.
          </h2>
        </Reveal>
        <Sub delay={1}>Your card is ready to share. Private repo names stay frosted unless you reveal them.</Sub>
      </div>
    </div>
  ),
};

export function buildSlides(d: WrapData): Slide[] {
  return [
    intro,
    commits,
    d.includesPrivate ? privateSplit : locked,
    ...(d.streak.days > 1 ? [streak] : []),
    bestMonth,
    weekday,
    ...(d.hours.some((h) => h > 0) ? [hours] : []),
    ...(d.lines ? [diff] : []),
    ...(d.repos.length ? [repos] : []),
    ...(d.languages.length ? [languages] : []),
    ...(d.stars > 0 ? [stars] : []),
    outro,
  ];
}
