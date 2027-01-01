"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Staff sign-in with a passcode, as owner or tech admin. */
export function LoginForm({
  next,
}: {
  /** Where to go after signing in. A path under /admin starts on the admin tab. */
  next: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState<"owner" | "admin">(
    next.startsWith("/admin") ? "admin" : "owner",
  );
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, passcode }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "Could not reach the server.");
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <div
        role="radiogroup"
        aria-label="Sign in as"
        className="grid grid-cols-2 gap-2 rounded-full bg-canvas-dark p-1"
      >
        {(["owner", "admin"] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={role === r}
            onClick={() => setRole(r)}
            className={`min-h-11 rounded-full text-sm font-semibold capitalize transition ${
              role === r ? "bg-white text-primary shadow-sm" : "text-ink/80"
            }`}
          >
            {r === "owner" ? "Owner" : "Tech admin"}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="text-sm font-medium">Passcode</span>
        <input
          type="password"
          className="field mt-1"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          autoComplete="current-password"
          autoFocus
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-primary-dark">
          {error}
        </p>
      )}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
