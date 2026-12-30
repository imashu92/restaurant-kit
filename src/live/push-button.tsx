"use client";

import { useState, useSyncExternalStore } from "react";
import { FaBell, FaCheck } from "react-icons/fa6";
import { getPushToken, pushSupport } from "../lib/firebase/push-client";

type State = "idle" | "working" | "on" | "error";

const noopSubscribe = () => () => {};

/** Opt-in to web push on this device. `endpoint` receives `{ token }` and stores it server-side. */
export function PushButton({
  endpoint,
  label,
  className = "btn-outline",
}: {
  endpoint: string;
  label: string;
  className?: string;
}) {
  const support = useSyncExternalStore(noopSubscribe, pushSupport, () => "ok");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function enable() {
    setState("working");
    setMessage("");
    try {
      const token = await getPushToken();
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error("Server refused the device");
      setState("on");
    } catch (e) {
      setState("error");
      setMessage(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  if (support === "unsupported")
    return (
      <p className="text-xs text-muted">
        This browser can&apos;t receive push alerts. On iPhone, add this site to
        your Home Screen first.
      </p>
    );
  if (support === "denied")
    return (
      <p className="text-xs text-muted">
        Notifications are blocked for this site in your browser settings.
      </p>
    );
  return (
    <div>
      <button
        type="button"
        onClick={enable}
        disabled={state === "working" || state === "on"}
        className={className}
      >
        {state === "on" ? <FaCheck aria-hidden /> : <FaBell aria-hidden />}
        {state === "on"
          ? "Alerts enabled"
          : state === "working"
            ? "Enabling…"
            : label}
      </button>
      {state === "error" && (
        <p role="alert" className="mt-1 text-xs text-primary-dark">
          {message}
        </p>
      )}
    </div>
  );
}
