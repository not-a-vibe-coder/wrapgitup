export type Repo = {
  name: string;
  owner: string;
  private: boolean;
  commits: number;
};

export type Language = {
  name: string;
  /** 0–100 share of bytes changed this year */
  pct: number;
  color: string;
};

/** Everything a wrap needs. Built from public GraphQL data, plus GitHub App data when private access is granted. */
export type WrapData = {
  year: number;
  user: { login: string; name: string; avatarUrl: string };
  includesPrivate: boolean;
  commits: { total: number; public: number; private: number };
  streak: { days: number; start: string; end: string };
  /** commits per month, Jan..Dec */
  months: number[];
  /** commits per weekday, Mon..Sun */
  weekdays: number[];
  /** commits per hour of day (user's local time), 0..23 */
  hours: number[];
  /** level 0–4 per day of the year */
  heatmap: number[];
  lines: { added: number; removed: number } | null;
  prs: { merged: number; reviewed: number } | null;
  repos: Repo[];
  languages: Language[];
  stars: number;
  activeDays: number;
};
