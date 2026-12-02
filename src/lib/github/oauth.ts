import type { NextRequest } from "next/server";

export function appConfig() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const slug = process.env.GITHUB_APP_SLUG;
  if (!clientId || !clientSecret || !slug || !process.env.SESSION_SECRET) return null;
  return { clientId, clientSecret, slug };
}

export function origin(req: NextRequest) {
  return process.env.APP_URL?.replace(/\/$/, "") ?? req.nextUrl.origin;
}

export const callbackUrl = (req: NextRequest) => `${origin(req)}/api/github/callback`;

export const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});
