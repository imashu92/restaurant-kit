"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { NotificationBell } from "../notifications/notification-bell";
import type { Role } from "../lib/auth/session";

const LINKS = [
  { href: "/owner", label: "Orders", role: "owner" },
  { href: "/owner/menu", label: "Menu & prices", role: "owner" },
  { href: "/admin", label: "System", role: "admin" },
  { href: "/admin/qr", label: "QR codes", role: "admin" },
] as const;

export function StaffNav({
  role,
  name,
}: {
  role: Exclude<Role, "customer">;
  name: string;
}) {
  const path = usePathname();
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    // Drop the Firebase staff session too (only loads the SDK if it was ever started).
    if (window.indexedDB) {
      const fb = await import("../lib/firebase/client").catch(() => null);
      await fb?.signOutFirebase().catch(() => {});
    }
    router.replace("/login");
    router.refresh();
  }
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <span className="font-display text-lg font-semibold text-primary">
          {name}
        </span>
        <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-canvas">
          {role === "admin" ? "Tech admin" : "Owner"}
        </span>
        <nav aria-label="Staff" className="flex flex-1 gap-1 overflow-x-auto">
          {LINKS.filter((l) => role === "admin" || l.role === "owner").map(
            (l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={path === l.href ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold ${
                  path === l.href
                    ? "bg-primary/10 text-primary"
                    : "text-ink/70 hover:bg-canvas-dark"
                }`}
              >
                {l.label}
              </Link>
            ),
          )}
        </nav>
        <NotificationBell mode="staff" href="/owner/notifications" />
        <Link href="/" className="text-sm text-muted hover:underline">
          Customer site
        </Link>
        <button
          onClick={logout}
          className="btn-ghost !min-h-9 border border-line"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
