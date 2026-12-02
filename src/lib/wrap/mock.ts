import type { WrapData } from "./types";

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3fd4e8",
  Rust: "#ffb547",
  Python: "#7c5cff",
  Go: "#5cf2a8",
  JavaScript: "#ff5fa2",
  Solidity: "#b06bff",
  CSS: "#f1eeff",
};

/** Deterministic mock wrap for a username — same input, same story. */
export function mockWrap(login: string, includePrivate: boolean, year = 2026): WrapData {
  const r = rng(hash(login.toLowerCase()));
  const between = (a: number, b: number) => Math.round(a + r() * (b - a));

  const days = year % 4 === 0 ? 366 : 365;
  const peakMonth = between(2, 10);
  const heatmap: number[] = [];
  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  const jan1 = new Date(Date.UTC(year, 0, 1));

  let publicCommits = 0;
  for (let d = 0; d < days; d++) {
    const date = new Date(jan1.getTime() + d * 864e5);
    const m = date.getUTCMonth();
    const wd = (date.getUTCDay() + 6) % 7;
    const monthBoost = 1 - Math.min(Math.abs(m - peakMonth), 5) * 0.14;
    const weekend = wd >= 5 ? 0.45 : 1;
    const n = r() < 0.18 ? 0 : Math.round(r() * 9 * monthBoost * weekend);
    heatmap.push(n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
    months[m] += n;
    weekdays[wd] += n;
    publicCommits += n;
  }

  // Private work multiplies the visible total when access is granted.
  const privateCommits = includePrivate ? Math.round(publicCommits * (1.4 + r() * 1.4)) : 0;
  const scale = (publicCommits + privateCommits) / publicCommits;
  const scaledMonths = months.map((v) => Math.round(v * scale));
  const scaledWeekdays = weekdays.map((v) => Math.round(v * scale));

  const peakHour = [23, 22, 14, 10, 1, 16][between(0, 5)];
  const hours = Array.from({ length: 24 }, (_, h) => {
    const dist = Math.min(Math.abs(h - peakHour), 24 - Math.abs(h - peakHour));
    return Math.max(0, Math.round((12 - dist) * (8 + r() * 6) * scale));
  });

  let best = 0;
  let run = 0;
  let bestEnd = 0;
  heatmap.forEach((lvl, i) => {
    run = lvl > 0 ? run + 1 : 0;
    if (run > best) {
      best = run;
      bestEnd = i;
    }
  });
  const fmt = (d: number) =>
    new Date(jan1.getTime() + d * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

  const langNames = Object.keys(LANG_COLORS).sort(() => r() - 0.5).slice(0, 5);
  const weights = [between(38, 60), between(14, 24), between(8, 14), between(4, 8), between(2, 5)];
  const wsum = weights.reduce((a, b) => a + b, 0);
  const languages = langNames.map((name, i) => ({
    name,
    color: LANG_COLORS[name],
    pct: Math.round((weights[i] / wsum) * 100),
  }));

  const repoNames = ["core-api", "dashboard", "contracts", "infra", "mobile-app", "dotfiles", "design-system", "indexer"];
  const isPrivate = [true, true, true, false, true, false, false, true];
  const total = publicCommits + privateCommits;
  const repos = repoNames
    .map((name, i) => ({
      name,
      owner: isPrivate[i] ? ["acme-labs", login, "quinance"][i % 3] : login,
      private: isPrivate[i],
      commits: Math.round(total * (0.05 + r() * 0.25)),
    }))
    .filter((repo) => includePrivate || !repo.private)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5);

  const display = login === "demo" ? "Ada Okafor" : login;

  return {
    year,
    user: {
      login,
      name: display,
      avatarUrl: login === "demo" ? "" : `https://github.com/${login}.png?size=200`,
    },
    includesPrivate: includePrivate,
    commits: { total, public: publicCommits, private: privateCommits },
    streak: { days: best, start: fmt(bestEnd - best + 1), end: fmt(bestEnd) },
    months: scaledMonths,
    weekdays: scaledWeekdays,
    hours,
    heatmap,
    lines: includePrivate ? { added: total * between(90, 160), removed: total * between(30, 70) } : null,
    prs: includePrivate ? { merged: between(40, 180), reviewed: between(30, 220) } : null,
    repos,
    languages,
    stars: between(3, 240),
    activeDays: heatmap.filter((v) => v > 0).length,
  };
}
