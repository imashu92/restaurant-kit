import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import {
  roleAtLeast,
  SESSION_COOKIE,
  verifySession,
  type Role,
  type Session,
} from "./session";

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

/** For server components / pages: redirect to login unless the visitor has `role`. */
export async function requireRolePage(
  role: Exclude<Role, "customer">,
  next: string,
): Promise<Session> {
  const s = await getSession();
  if (!s || !roleAtLeast(s.role, role))
    redirect(`/login?next=${encodeURIComponent(next)}`);
  return s;
}

/** For route handlers: returns a 401/403 response, or the session when allowed. */
export async function requireRoleApi(
  role: Exclude<Role, "customer">,
): Promise<Session | NextResponse> {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!roleAtLeast(s.role, role))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return s;
}
