import { NextResponse } from "next/server";
import { z } from "zod";
import {
  expectedPasscode,
  passcodeMatches,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
} from "../lib/auth/session";
import { clientIp, rateLimit } from "../lib/rate-limit";

const Body = z.object({
  role: z.enum(["owner", "admin"]),
  passcode: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 8, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts. Try again in a few minutes." },
      { status: 429 },
    );
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { role, passcode } = parsed.data;

  const expected = expectedPasscode(role);
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = expected ? await signSession({ role, exp }) : null;
  if (!expected || !token) {
    return NextResponse.json(
      { error: "Staff login is not configured on this server." },
      { status: 503 },
    );
  }
  if (!(await passcodeMatches(passcode, expected))) {
    return NextResponse.json({ error: "Incorrect passcode" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, role });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
