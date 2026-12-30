import { NextResponse, type NextRequest } from "next/server";
import { roleAtLeast, SESSION_COOKIE, verifySession } from "./session";

/**
 * First line of defence for staff areas. Route handlers and pages re-check the role
 * themselves (defence in depth), so this is never the only gate.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const needsAdmin =
    pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const allowed =
    session && roleAtLeast(session.role, needsAdmin ? "admin" : "owner");
  if (allowed) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: session ? "Forbidden" : "Not signed in" },
      { status: session ? 403 : 401 },
    );
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/owner/:path*",
    "/admin/:path*",
    "/api/owner/:path*",
    "/api/admin/:path*",
  ],
};
