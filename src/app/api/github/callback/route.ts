import { NextResponse, type NextRequest } from "next/server";
import { appConfig, callbackUrl, cookieOpts } from "@/lib/github/oauth";
import { sealSession, SESSION_COOKIE, STATE_COOKIE, YEAR_COOKIE } from "@/lib/github/session";

const GH = { Accept: "application/vnd.github+json", "User-Agent": "wrapgitup", "X-GitHub-Api-Version": "2022-11-28" };

function fail(req: NextRequest, reason: string) {
  const url = new URL("/", req.url);
  url.searchParams.set("connect", reason);
  return NextResponse.redirect(url);
}

/**
 * Step 2: GitHub redirects here after sign-in, and again after installing the app
 * (with "Request user authorization during installation" enabled).
 */
export async function GET(req: NextRequest) {
  const cfg = appConfig();
  if (!cfg) return fail(req, "not_configured");

  const q = req.nextUrl.searchParams;
  const code = q.get("code");
  const state = q.get("state");
  const fromInstall = q.has("installation_id");
  if (!code) return fail(req, "denied");
  // Installation redirects don't carry our state; sign-in redirects must match it.
  if (!fromInstall && (!state || state !== req.cookies.get(STATE_COOKIE)?.value)) return fail(req, "state");

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: callbackUrl(req) }),
    cache: "no-store",
  });
  const tok = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!tok.access_token) return fail(req, "exchange");

  const auth = { ...GH, Authorization: `Bearer ${tok.access_token}` };
  const me = (await (await fetch("https://api.github.com/user", { headers: auth, cache: "no-store" })).json()) as { login?: string };
  if (!me.login) return fail(req, "user");

  const maxAge = Math.min(tok.expires_in ?? 8 * 3600, 8 * 3600);
  const sealed = await sealSession({ token: tok.access_token, login: me.login, exp: Date.now() + maxAge * 1000 });

  const year = req.cookies.get(YEAR_COOKIE)?.value;
  // Signed in but the app isn't installed anywhere yet → send them to pick repos.
  const inst = (await (await fetch("https://api.github.com/user/installations", { headers: auth, cache: "no-store" })).json()) as {
    total_count?: number;
  };
  const next =
    inst.total_count === 0
      ? `https://github.com/apps/${cfg.slug}/installations/new`
      : new URL(
          `/wrap/${encodeURIComponent(me.login)}?private=1${year ? `&year=${year}` : ""}`,
          req.url,
        ).toString();

  const res = NextResponse.redirect(next);
  res.cookies.set(SESSION_COOKIE, sealed, cookieOpts(maxAge));
  res.cookies.delete(STATE_COOKIE);
  if (inst.total_count !== 0) res.cookies.delete(YEAR_COOKIE);
  return res;
}
