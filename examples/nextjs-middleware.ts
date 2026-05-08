/**
 * Next.js middleware example. Save as `middleware.ts` at your project root.
 * Runs on every request — the helper internally skips /api, /_next, static, etc.
 */
import { NextResponse, type NextRequest } from "next/server";
import { handle } from "@deepthix/inapp-escape";

export function middleware(req: NextRequest) {
  const result = handle({
    url: req.url,
    userAgent: req.headers.get("user-agent") ?? "",
    method: req.method,
    accept: req.headers.get("accept") ?? "",
  });

  if (!result) return NextResponse.next();

  return new NextResponse(result.html, {
    status: result.status,
    headers: result.headers,
  });
}

export const config = {
  // Run on everything except internals & static — the lib also has its own guards.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
