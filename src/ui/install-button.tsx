"use client";

import { useEffect, useState } from "react";
import { FaDownload } from "react-icons/fa6";

/** Chrome's install event; not in TypeScript's DOM types because only Chromium browsers have it. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

/**
 * Offers to put the site on the phone's home screen, where it opens like an app. Shows only when the browser
 * says it can install (Chrome and Samsung Internet on Android), so it never appears inside the installed app.
 */
export function InstallButton({
  label = "Install the app",
  className = "btn-outline",
}: {
  label?: string;
  /** Any button class. */
  className?: string;
}) {
  const [offer, setOffer] = useState<InstallPromptEvent | null>(null);
  useEffect(() => {
    const onOffer = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallPromptEvent);
    };
    const done = () => setOffer(null);
    window.addEventListener("beforeinstallprompt", onOffer);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", onOffer);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (!offer) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        // An offer can be used once; the browser sends a new one if it is dismissed.
        setOffer(null);
        void offer.prompt();
      }}
    >
      <FaDownload aria-hidden /> {label}
    </button>
  );
}
