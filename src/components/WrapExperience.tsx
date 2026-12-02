"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { mockWrap } from "@/lib/wrap/mock";
import { Loader } from "./story/Loader";
import { StoryPlayer } from "./story/StoryPlayer";
import { SummaryScreen } from "./summary/SummaryScreen";

type Phase = "loading" | "story" | "summary";

const noop = () => () => {};
/** True only in the browser; the wrap is personal data, so it never renders on the server. */
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

export function WrapExperience({ login, includePrivate }: { login: string; includePrivate: boolean }) {
  // TODO: swap for the real fetch (public GraphQL + GitHub App installation token).
  const data = useMemo(() => mockWrap(login, includePrivate), [login, includePrivate]);
  const [phase, setPhase] = useState<Phase>("loading");
  useEffect(() => {
    document.title = `@${login}'s ${data.year}, unwrapped | wrapgitup`;
  }, [login, data.year]);
  const toStory = useCallback(() => setPhase("story"), []);
  const toSummary = useCallback(() => setPhase("summary"), []);

  const mounted = useMounted();

  if (!mounted) return <div className="fixed inset-0 bg-ink" />;
  if (phase === "loading") return <Loader data={data} onDone={toStory} />;
  if (phase === "story") return <StoryPlayer data={data} onDone={toSummary} />;
  return <SummaryScreen data={data} onReplay={() => setPhase("story")} />;
}
