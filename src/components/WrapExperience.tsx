"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { mockWrap } from "@/lib/wrap/mock";
import type { WrapData } from "@/lib/wrap/types";
import { Loader } from "./story/Loader";
import { StoryPlayer } from "./story/StoryPlayer";
import { SummaryScreen } from "./summary/SummaryScreen";

type Phase = "loading" | "story" | "summary";
type WrapFailure = { error: string; message: string; viewer?: string };

const noop = () => () => {};
/** True only in the browser; the wrap is personal data, so it never renders on the server. */
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

function ErrorScreen({ login, failure, year }: { login: string; failure: WrapFailure; year?: number }) {
  const ys = year ? `year=${year}` : "";
  const actions: { href: string; label: string; primary?: boolean }[] = [];
  if (failure.error === "auth_required") actions.push({ href: `/api/github/login${ys ? `?${ys}` : ""}`, label: "Connect GitHub", primary: true });
  if (failure.error === "wrong_user" && failure.viewer)
    actions.push({ href: `/wrap/${failure.viewer}?private=1${ys ? `&${ys}` : ""}`, label: `Unwrap @${failure.viewer}`, primary: true });
  if (failure.error === "auth_required" || failure.error === "wrong_user")
    actions.push({ href: `/wrap/${login}${ys ? `?${ys}` : ""}`, label: "Public wrap only" });
  if (failure.error === "rate_limited" || failure.error === "github_error")
    actions.push({ href: `/wrap/${login}${ys ? `?${ys}` : ""}`, label: "Try again", primary: true });
  actions.push({ href: "/", label: "Try another username" });

  return (
    <main className="fixed inset-0 grid place-items-center bg-ink px-5">
      <Atmosphere palette="night" intensity={0.5} />
      <div className="glass-strong relative w-full max-w-md rounded-3xl p-7">
        <p className="font-mono text-[13px] text-frost-faint">wrapgitup unwrap @{login}</p>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em]">
          {{
            not_found: `No GitHub user called @${login}.`,
            auth_required: "Private repos need your OK first.",
            wrong_user: "Private repos are only for your own wrap.",
            rate_limited: "GitHub needs a breather.",
          }[failure.error] ?? "Couldn't unwrap this one."}
        </h1>
        {failure.error !== "not_found" && <p className="mt-3 text-frost-dim">{failure.message}</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          {actions.map((a) => (
            <a
              key={a.label}
              href={a.href}
              className={
                a.primary
                  ? "rounded-full bg-frost px-5 py-3 text-[15px] font-semibold text-ink"
                  : "glass rounded-full px-5 py-3 text-[15px] font-medium"
              }
            >
              {a.label}
            </a>
          ))}
        </div>
      </div>
      <Link href="/" className="absolute top-6 left-6 font-bold tracking-tight">
        wrapgitup
      </Link>
    </main>
  );
}

export function WrapExperience({ login, includePrivate, year }: { login: string; includePrivate: boolean; year?: number }) {
  const isDemo = login.toLowerCase() === "demo";
  const [data, setData] = useState<WrapData | null>(() => (isDemo ? mockWrap("demo", includePrivate, year) : null));
  const [failure, setFailure] = useState<WrapFailure | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const toStory = useCallback(() => setPhase("story"), []);
  const toSummary = useCallback(() => setPhase("summary"), []);
  const mounted = useMounted();

  useEffect(() => {
    document.title = `@${login}'s year, unwrapped | wrapgitup`;
  }, [login]);

  useEffect(() => {
    if (isDemo) return;
    const ctrl = new AbortController();
    const q = new URLSearchParams({ login, tz: String(new Date().getTimezoneOffset()) });
    if (includePrivate) q.set("private", "1");
    if (year) q.set("year", String(year));
    fetch(`/api/wrap?${q}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) setFailure(body as WrapFailure);
        else setData(body as WrapData);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setFailure({ error: "github_error", message: "Couldn't reach wrapgitup. Check your connection." });
      });
    return () => ctrl.abort();
  }, [login, includePrivate, isDemo, year]);

  if (!mounted) return <div className="fixed inset-0 bg-ink" />;
  if (failure) return <ErrorScreen login={login} failure={failure} year={year} />;
  if (phase === "loading" || !data)
    return <Loader login={login} includesPrivate={includePrivate} data={data} onDone={toStory} />;
  if (phase === "story") return <StoryPlayer data={data} onDone={toSummary} />;
  return <SummaryScreen data={data} onReplay={() => setPhase("story")} />;
}
