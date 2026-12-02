"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import type { WrapData } from "@/lib/wrap/types";

const STEP_MS = 650;

export function Loader({ data, onDone }: { data: WrapData; onDone: () => void }) {
  const privateRepos = data.repos.filter((r) => r.private).length;
  const lines = [
    "fetching public contributions",
    ...(data.includesPrivate ? [`reading private repos (${privateRepos + 18} granted)`] : []),
    `counting ${data.commits.total.toLocaleString()} commits`,
    "finding your best month, day and hour",
    "clearing the frost",
  ];
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (done >= lines.length) {
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setDone((d) => d + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [done, lines.length, onDone]);

  const pct = Math.round((done / lines.length) * 100);

  return (
    <div className="fixed inset-0 grid place-items-center bg-ink px-5" role="status" aria-live="polite">
      <Atmosphere palette="night" intensity={0.55} />
      <div className="glass-strong relative w-full max-w-md rounded-3xl p-6 font-mono text-[13px]">
        <p className="text-frost">
          <span className="text-frost-faint">$</span> wrapgitup unwrap @{data.user.login}
          {data.includesPrivate && <span className="text-frost-faint"> --private</span>}
        </p>
        <ul className="mt-4 space-y-2">
          {lines.map((l, i) => (
            <motion.li
              key={l}
              initial={{ opacity: 0 }}
              animate={{ opacity: i <= done ? 1 : 0 }}
              className="flex gap-3"
            >
              <span className={i < done ? "text-add" : "text-frost-faint"}>{i < done ? "✓" : "…"}</span>
              <span className={i < done ? "text-frost-dim" : "text-frost"}>{l}</span>
            </motion.li>
          ))}
        </ul>
        <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-frost transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-right text-frost-faint">{pct}%</p>
      </div>
      <p className="relative mt-6 max-w-sm text-center text-sm text-frost-faint">
        {data.includesPrivate ? "We read commit history only. Your code is never stored." : "Reading public GitHub data."}
      </p>
    </div>
  );
}
