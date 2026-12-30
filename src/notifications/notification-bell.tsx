"use client";

import Link from "next/link";
import { FaBell } from "react-icons/fa6";
import type { FeedMode } from "../lib/notifications";
import { useNotifications } from "./use-notifications";

export function NotificationBell({
  mode,
  href,
}: {
  mode: FeedMode;
  href: string;
}) {
  const { unread } = useNotifications(mode);
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative grid size-11 shrink-0 place-items-center rounded-full text-ink/80 transition hover:bg-sand"
    >
      <FaBell size={19} aria-hidden />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-spice px-1 text-[11px] font-bold leading-5 text-white ring-2 ring-cream"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
