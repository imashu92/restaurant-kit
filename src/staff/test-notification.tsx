"use client";

import { useState } from "react";

export function TestNotification() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/test-notification", {
      method: "POST",
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg("Request failed.");
    const { results } = (await res.json()) as {
      results: { channel: string; ok: boolean; detail?: string }[];
    };
    setMsg(
      results.length
        ? results
            .map(
              (r) =>
                `${r.channel}: ${r.ok ? "sent ✓" : `failed (${r.detail})`}`,
            )
            .join(" · ")
        : "No external channels are configured, so nothing was sent.",
    );
  }
  return (
    <div className="card mt-6 flex flex-wrap items-center gap-4 p-5">
      <div className="flex-1">
        <p className="font-semibold">Send a test notification</p>
        <p className="text-sm text-muted">
          Pushes a sample order to every configured channel (Telegram /
          webhook).
        </p>
      </div>
      <button onClick={send} disabled={busy} className="btn-primary">
        {busy ? "Sending…" : "Send test"}
      </button>
      {msg && (
        <p role="status" className="w-full text-sm font-medium">
          {msg}
        </p>
      )}
    </div>
  );
}
