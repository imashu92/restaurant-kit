/**
 * Role model
 *   customer – anonymous guest. No login; orders are tracked by their unguessable id.
 *   owner    – restaurant staff: orders board, sold-out toggles.
 *   admin    – tech admin: everything the owner can do + system health, QR codes.
 *
 * Staff sign in with a passcode; we issue an HMAC-signed, httpOnly cookie.
 * Uses Web Crypto only, so it runs in both the proxy and route handlers.
 */
export type Role = "customer" | "owner" | "admin";
export const SESSION_COOKIE = "staff_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

const RANK: Record<Role, number> = { customer: 0, owner: 1, admin: 2 };
/** True when `role` is at least as privileged as `required` (admin ⊇ owner ⊇ customer). */
export const roleAtLeast = (role: Role, required: Role) =>
  RANK[role] >= RANK[required];

export interface Session {
  role: Role;
  exp: number; // unix seconds
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array {
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function getSecret(): string | null {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  // Dev convenience only. Production fails closed (no secret => no sessions).
  return process.env.NODE_ENV === "production"
    ? null
    : "dev-only-insecure-secret-change-me";
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSession(
  session: Session,
  secret = getSecret(),
): Promise<string | null> {
  if (!secret) return null;
  const payload = b64url(enc.encode(JSON.stringify(session)));
  const sig = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(secret),
    enc.encode(payload),
  );
  return `${payload}.${b64url(new Uint8Array(sig))}`;
}

export async function verifySession(
  token: string | undefined | null,
  secret = getSecret(),
  now = Date.now(),
): Promise<Session | null> {
  if (!token || !secret) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(secret),
      fromB64url(sig) as BufferSource,
      enc.encode(payload),
    );
    if (!ok) return null;
    const s = JSON.parse(dec.decode(fromB64url(payload))) as Session;
    if ((s.role !== "owner" && s.role !== "admin") || typeof s.exp !== "number")
      return null;
    return s.exp * 1000 > now ? s : null;
  } catch {
    return null;
  }
}

/** Constant-time passcode comparison (hash both sides so lengths can't leak). */
export async function passcodeMatches(
  input: string,
  expected: string,
): Promise<boolean> {
  const [a, b] = await Promise.all(
    [input, expected].map(
      async (v) =>
        new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(v))),
    ),
  );
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Configured passcode for a staff role, with insecure dev defaults outside production. */
export function expectedPasscode(role: "owner" | "admin"): string | null {
  const v = process.env[role === "owner" ? "OWNER_PASSCODE" : "ADMIN_PASSCODE"];
  if (v && v.length >= 6) return v;
  if (process.env.NODE_ENV !== "production")
    return role === "owner" ? "owner123" : "admin123";
  return null;
}
