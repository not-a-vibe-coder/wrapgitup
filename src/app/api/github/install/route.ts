import { NextResponse, type NextRequest } from "next/server";

/**
 * Starts the private-repo flow.
 * With GITHUB_APP_SLUG set, sends the user to install the wrapgitup GitHub App
 * (read-only: Metadata + Contents), where they pick which repos to include.
 * Until the app exists, falls back to the private demo story.
 */
export function GET(req: NextRequest) {
  const slug = process.env.GITHUB_APP_SLUG;
  if (!slug) {
    return NextResponse.redirect(new URL("/wrap/demo?private=1", req.url));
  }
  return NextResponse.redirect(`https://github.com/apps/${slug}/installations/new`);
}
