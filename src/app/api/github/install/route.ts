import { NextResponse, type NextRequest } from "next/server";

/** Kept for old links: the private flow now starts at sign-in, which sends users to install if needed. */
export function GET(req: NextRequest) {
  return NextResponse.redirect(new URL("/api/github/login", req.url));
}
