import { NextResponse, type NextRequest } from "next/server";
import { fetchWrap, WrapError } from "@/lib/github/fetchWrap";
import { openSession, SESSION_COOKIE } from "@/lib/github/session";

const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/**
 * GET /api/wrap?login=octocat&private=1&tz=-60
 * Public wraps use the server's GITHUB_TOKEN. Private wraps use the signed-in user's
 * own token, and only for their own login.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const login = q.get("login") ?? "";
  const wantsPrivate = q.get("private") === "1";
  const thisYear = new Date().getUTCFullYear();
  const yearParam = Number(q.get("year") || thisYear);
  const year = Number.isInteger(yearParam) && yearParam >= 2008 && yearParam <= thisYear ? yearParam : thisYear;
  const tzOffset = Math.max(-840, Math.min(840, Number(q.get("tz")) || 0));

  if (!USERNAME.test(login)) {
    return NextResponse.json({ error: "bad_login", message: "That isn't a valid GitHub username." }, { status: 400 });
  }

  let token = process.env.GITHUB_TOKEN ?? "";
  let includesPrivate = false;

  if (wantsPrivate) {
    const session = await openSession(req.cookies.get(SESSION_COOKIE)?.value).catch(() => null);
    if (!session) {
      return NextResponse.json(
        { error: "auth_required", message: "Connect GitHub to include your private repos." },
        { status: 401 },
      );
    }
    if (session.login.toLowerCase() !== login.toLowerCase()) {
      return NextResponse.json(
        { error: "wrong_user", message: `You're connected as @${session.login}. Private repos can only be included in your own wrap.`, viewer: session.login },
        { status: 403 },
      );
    }
    token = session.token;
    includesPrivate = true;
  }

  if (!token) {
    return NextResponse.json(
      { error: "not_configured", message: "wrapgitup isn't connected to GitHub yet. Set GITHUB_TOKEN on the server." },
      { status: 503 },
    );
  }

  try {
    const data = await fetchWrap({ login, token, includesPrivate, tzOffset, year });
    return NextResponse.json(data, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (e) {
    if (e instanceof WrapError) {
      const status = { not_found: 404, rate_limited: 429, not_configured: 503, github_error: 502 }[e.code];
      return NextResponse.json({ error: e.code, message: e.message }, { status });
    }
    console.error(e);
    return NextResponse.json({ error: "github_error", message: "Something went wrong reading GitHub." }, { status: 502 });
  }
}
