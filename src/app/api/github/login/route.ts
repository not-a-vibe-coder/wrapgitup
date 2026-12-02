import { NextResponse, type NextRequest } from "next/server";
import { appConfig, callbackUrl, cookieOpts } from "@/lib/github/oauth";
import { randomState, STATE_COOKIE, YEAR_COOKIE } from "@/lib/github/session";

/** Step 1 of the private flow: ask GitHub who the user is (GitHub App user authorization). */
export function GET(req: NextRequest) {
  const cfg = appConfig();
  // Never fall back to sample data silently: tell the user connecting isn't available.
  if (!cfg) return NextResponse.redirect(new URL("/?connect=not_configured", req.url));

  const state = randomState();
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", cfg.clientId);
  url.searchParams.set("redirect_uri", callbackUrl(req));
  url.searchParams.set("state", state);

  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, state, cookieOpts(600));
  const year = req.nextUrl.searchParams.get("year");
  if (year && /^\d{4}$/.test(year)) res.cookies.set(YEAR_COOKIE, year, cookieOpts(1800));
  return res;
}
