"use client";

import { useState } from "react";

interface Result {
  bot?: string;
  configuredChatId?: string | null;
  chats?: { id: string; name: string }[];
  error?: string;
}

export function TelegramSetup() {
  const [r, setR] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    const res = await fetch("/api/admin/telegram-setup", {
      method: "POST",
    }).catch(() => null);
    setBusy(false);
    setR((await res?.json().catch(() => null)) ?? { error: "Request failed." });
  }

  return (
    <div className="card mt-6 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <p className="font-semibold">Telegram setup helper</p>
          <p className="text-sm text-muted">
            Checks the bot token and finds your chat ID.
          </p>
        </div>
        <button onClick={run} disabled={busy} className="btn-outline">
          {busy ? "Checking…" : "Check Telegram"}
        </button>
      </div>
      {r?.error && (
        <p role="alert" className="mt-3 text-sm font-medium text-primary-dark">
          {r.error}
        </p>
      )}
      {r && !r.error && (
        <div role="status" className="mt-3 space-y-2 text-sm">
          <p>
            ✓ Bot token works
            {r.bot ? (
              <>
                {" "}
                — bot is <strong>@{r.bot}</strong>
              </>
            ) : null}
            .
          </p>
          {r.chats?.length ? (
            <>
              <p>
                Chats that have messaged the bot (copy the ID into{" "}
                <code>TELEGRAM_CHAT_ID</code>):
              </p>
              <ul className="space-y-1">
                {r.chats.map((c) => (
                  <li key={c.id} className="flex items-center gap-2">
                    <code className="rounded bg-canvas-dark px-2 py-0.5">
                      {c.id}
                    </code>{" "}
                    {c.name}
                    {r.configuredChatId === c.id && (
                      <span className="font-semibold text-success">
                        ← currently configured
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>
              No chats found yet. Open Telegram, find your bot, press{" "}
              <strong>Start</strong> and send it any message (for a group: add
              the bot, then send a message in the group), then press the button
              again.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
