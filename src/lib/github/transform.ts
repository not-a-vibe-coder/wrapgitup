import type { Language, Repo, WrapData } from "@/lib/wrap/types";

/** Shape of the GraphQL response we ask for in fetchWrap.ts. */
export type GqlUser = {
  login: string;
  name: string | null;
  avatarUrl: string;
  contributionsCollection: {
    totalCommitContributions: number;
    restrictedContributionsCount: number;
    totalPullRequestReviewContributions: number;
    contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] };
    commitContributionsByRepository: {
      contributions: { totalCount: number };
      repository: {
        name: string;
        owner: { login: string };
        isPrivate: boolean;
        languages: { edges: { size: number; node: { name: string; color: string | null } }[] };
      };
    }[];
  };
  repositories: { nodes: { stargazerCount: number }[] };
};

export type Extras = {
  /** ISO timestamps (UTC) of the user's commits, sampled from top repos */
  commitDates: string[];
  /** browser's Date#getTimezoneOffset(), minutes */
  tzOffset: number;
  lines: { added: number; removed: number } | null;
  mergedPrs: number | null;
};

const FALLBACK_COLORS = ["#3fd4e8", "#ff5fa2", "#7c5cff", "#ffb547", "#5cf2a8"];

export function longestStreak(days: { date: string; count: number }[]) {
  let best = 0, run = 0, bestEnd = -1;
  days.forEach((d, i) => {
    run = d.count > 0 ? run + 1 : 0;
    if (run > best) {
      best = run;
      bestEnd = i;
    }
  });
  if (best === 0) return { days: 0, start: "", end: "" };
  const fmt = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { days: best, start: fmt(days[bestEnd - best + 1].date), end: fmt(days[bestEnd].date) };
}

export function aggregateLanguages(
  repos: GqlUser["contributionsCollection"]["commitContributionsByRepository"],
): Language[] {
  const weights = new Map<string, { w: number; color: string | null }>();
  for (const r of repos) {
    const edges = r.repository.languages.edges;
    const total = edges.reduce((a, e) => a + e.size, 0);
    if (!total) continue;
    for (const e of edges) {
      const prev = weights.get(e.node.name) ?? { w: 0, color: e.node.color };
      prev.w += r.contributions.totalCount * (e.size / total);
      weights.set(e.node.name, prev);
    }
  }
  const top = [...weights.entries()].sort((a, b) => b[1].w - a[1].w).slice(0, 5);
  const sum = top.reduce((a, [, v]) => a + v.w, 0) || 1;
  return top.map(([name, v], i) => ({
    name,
    pct: Math.max(1, Math.round((v.w / sum) * 100)),
    color: v.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length],
  }));
}

export function hourHistogram(dates: string[], tzOffset: number) {
  const hours = Array(24).fill(0);
  for (const iso of dates) {
    const t = new Date(iso).getTime() - tzOffset * 60_000;
    if (!Number.isNaN(t)) hours[new Date(t).getUTCHours()]++;
  }
  return hours;
}

export function toWrapData(u: GqlUser, year: number, includesPrivate: boolean, x: Extras): WrapData {
  const cc = u.contributionsCollection;
  const days = cc.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date.startsWith(String(year)))
    .map((d) => ({ date: d.date, count: d.contributionCount }));

  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  for (const d of days) {
    const date = new Date(`${d.date}T00:00:00Z`);
    months[date.getUTCMonth()] += d.count;
    weekdays[(date.getUTCDay() + 6) % 7] += d.count;
  }
  const max = Math.max(1, ...days.map((d) => d.count));
  const heatmap = days.map((d) => (d.count === 0 ? 0 : Math.min(4, Math.ceil((d.count / max) * 4))));

  const byRepo = cc.commitContributionsByRepository;
  const privateByRepo = byRepo.filter((r) => r.repository.isPrivate).reduce((a, r) => a + r.contributions.totalCount, 0);
  // Without private access, private commits only exist as GitHub's anonymous "restricted" count.
  const total = includesPrivate ? cc.totalCommitContributions : cc.totalCommitContributions + cc.restrictedContributionsCount;
  const priv = includesPrivate ? Math.min(total, privateByRepo) : 0;

  const repos: Repo[] = byRepo
    .map((r) => ({
      name: r.repository.name,
      owner: r.repository.owner.login,
      private: r.repository.isPrivate,
      commits: r.contributions.totalCount,
    }))
    .filter((r) => includesPrivate || !r.private)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5);

  const hours = x.commitDates.length ? hourHistogram(x.commitDates, x.tzOffset) : Array(24).fill(0);

  return {
    year,
    user: { login: u.login, name: u.name || u.login, avatarUrl: u.avatarUrl },
    includesPrivate,
    commits: { total, public: total - priv, private: priv },
    streak: longestStreak(days),
    months,
    weekdays,
    hours,
    heatmap,
    lines: includesPrivate ? x.lines : null,
    prs: includesPrivate && x.mergedPrs !== null ? { merged: x.mergedPrs, reviewed: cc.totalPullRequestReviewContributions } : null,
    repos,
    languages: aggregateLanguages(byRepo.filter((r) => includesPrivate || !r.repository.isPrivate)),
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
    activeDays: days.filter((d) => d.count > 0).length,
  };
}
