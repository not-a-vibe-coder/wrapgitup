import type { WrapData } from "@/lib/wrap/types";
import { toWrapData, type GqlUser } from "./transform";

export class WrapError extends Error {
  constructor(
    public code: "not_found" | "not_configured" | "rate_limited" | "github_error",
    message: string,
  ) {
    super(message);
  }
}

const API = "https://api.github.com";

const QUERY = /* GraphQL */ `
  query Wrap($login: String!, $from: DateTime!, $to: DateTime!, $prQuery: String!, $withPrs: Boolean!) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 200)
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestReviewContributions
        contributionCalendar {
          weeks { contributionDays { date contributionCount } }
        }
        commitContributionsByRepository(maxRepositories: 25) {
          contributions { totalCount }
          repository {
            name
            owner { login }
            isPrivate
            languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
              edges { size node { name color } }
            }
          }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
        nodes { stargazerCount }
      }
    }
    mergedPrs: search(type: ISSUE, query: $prQuery, first: 0) @include(if: $withPrs) {
      issueCount
    }
  }
`;

function headers(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "wrapgitup",
  };
}

function checkRate(res: Response) {
  if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
    throw new WrapError("rate_limited", "GitHub rate limit reached. Try again in a few minutes.");
  }
}

async function graphql<T>(token: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${API}/graphql`, {
    method: "POST",
    headers: { ...headers(token), "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables }),
    cache: "no-store",
  });
  checkRate(res);
  if (res.status === 401) throw new WrapError("github_error", "GitHub rejected the token.");
  const json = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (json.errors?.some((e) => e.type === "NOT_FOUND")) throw new WrapError("not_found", "No GitHub user with that name.");
  if (json.errors?.some((e) => e.type === "RATE_LIMITED")) throw new WrapError("rate_limited", "GitHub rate limit reached.");
  if (!json.data) throw new WrapError("github_error", json.errors?.[0]?.message ?? "GitHub returned no data.");
  return json.data;
}

async function rest<T>(token: string, path: string): Promise<{ status: number; body: T | null }> {
  const res = await fetch(`${API}${path}`, { headers: headers(token), cache: "no-store" });
  checkRate(res);
  if (res.status === 202 || res.status === 204 || !res.ok) return { status: res.status, body: null };
  return { status: res.status, body: (await res.json()) as T };
}

type CommitItem = { commit: { author: { date: string } | null } };
type ContributorStats = { author: { login: string } | null; weeks: { w: number; a: number; d: number }[] }[];

export async function fetchWrap(opts: {
  login: string;
  token: string;
  includesPrivate: boolean;
  tzOffset: number;
  year?: number;
}): Promise<WrapData> {
  const year = opts.year ?? new Date().getUTCFullYear();
  const from = `${year}-01-01T00:00:00Z`;
  const to = `${year}-12-31T23:59:59Z`;

  const data = await graphql<{ user: GqlUser | null; mergedPrs?: { issueCount: number } }>(opts.token, {
    login: opts.login,
    from,
    to,
    withPrs: opts.includesPrivate,
    prQuery: `is:pr is:merged author:${opts.login} merged:${year}-01-01..${year}-12-31`,
  });
  if (!data.user) throw new WrapError("not_found", "No GitHub user with that name.");
  const u = data.user;

  // Sample commit timestamps and line totals from the user's top repos.
  const top = u.contributionsCollection.commitContributionsByRepository
    .filter((r) => opts.includesPrivate || !r.repository.isPrivate)
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .slice(0, 5);

  const yearStart = Date.UTC(year, 0, 1) / 1000;
  const yearEnd = Date.UTC(year + 1, 0, 1) / 1000;

  const perRepo = await Promise.all(
    top.map(async ({ repository: r }) => {
      const repo = `/repos/${r.owner.login}/${r.name}`;
      const [commits, stats] = await Promise.all([
        rest<CommitItem[]>(opts.token, `${repo}/commits?author=${encodeURIComponent(u.login)}&since=${from}&until=${to}&per_page=100`),
        opts.includesPrivate ? rest<ContributorStats>(opts.token, `${repo}/stats/contributors`) : Promise.resolve({ status: 0, body: null }),
      ]);
      const dates = (commits.body ?? []).map((c) => c.commit.author?.date).filter((d): d is string => !!d);
      let added = 0, removed = 0;
      const mine = stats.body?.find((s) => s.author?.login.toLowerCase() === u.login.toLowerCase());
      for (const w of mine?.weeks ?? []) {
        if (w.w >= yearStart && w.w < yearEnd) {
          added += w.a;
          removed += w.d;
        }
      }
      return { dates, added, removed, hasStats: !!mine };
    }),
  );

  const anyStats = perRepo.some((p) => p.hasStats);
  return toWrapData(u, year, opts.includesPrivate, {
    commitDates: perRepo.flatMap((p) => p.dates),
    tzOffset: opts.tzOffset,
    lines: anyStats
      ? { added: perRepo.reduce((a, p) => a + p.added, 0), removed: perRepo.reduce((a, p) => a + p.removed, 0) }
      : null,
    mergedPrs: data.mergedPrs?.issueCount ?? null,
  });
}
