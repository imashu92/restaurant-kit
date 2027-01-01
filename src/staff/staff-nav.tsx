"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { NotificationBell } from "../notifications/notification-bell";
import type { Role } from "../lib/auth/session";

const LINKS: {
  href: string;
  label: string;
  /** Shorter wording for phones, so every tab fits without scrolling. */
  short?: string;
  role: "owner" | "admin";
}[] = [
  { href: "/owner", label: "Orders", role: "owner" },
  { href: "/owner/menu", label: "Menu & prices", short: "Menu", role: "owner" },
  { href: "/admin", label: "System", role: "admin" },
  { href: "/admin/qr", label: "QR codes", short: "QR", role: "admin" },
];

/** The bar above every staff page. An owner sees Orders and Menu; an admin also sees System and QR codes. */
export function StaffNav({
  role,
  name,
}: {
  /** Who is signed in. */
  role: Exclude<Role, "customer">;
  /** The restaurant's name. */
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
  const links = LINKS.filter((l) => role === "admin" || l.role === "owner");
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white print:hidden">
      {/* Phones: name and account buttons on top, tabs below across the full width. Wider screens: one row. */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-4 pt-2 lg:gap-x-6 lg:py-2">
        <span className="min-w-0 truncate font-display text-lg font-semibold text-primary">
          {name}
        </span>
        <span className="hidden rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-canvas sm:inline">
          {role === "admin" ? "Tech admin" : "Owner"}
        </span>
        <div className="ml-auto flex items-center gap-1 lg:order-last">
          <NotificationBell mode="staff" href="/owner/notifications" />
          <Link
            href="/"
            className="tap hidden px-2 text-sm text-muted sm:inline-flex"
          >
            Customer site
          </Link>
          <button onClick={logout} className="btn-ghost !px-3">
            Sign out
          </button>
        </div>
        <nav
          aria-label="Staff"
          className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 pb-2 lg:mx-0 lg:w-auto lg:p-0"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={`flex min-h-11 shrink-0 grow items-center justify-center whitespace-nowrap rounded-full px-3 text-sm font-semibold lg:grow-0 ${
                path === l.href
                  ? "bg-primary/10 text-primary"
                  : "text-ink/70 hover:bg-canvas-dark"
              }`}
            >
              {l.short ? (
                <>
                  <span className="sm:hidden">{l.short}</span>
                  <span className="hidden sm:inline">{l.label}</span>
                </>
              ) : (
                l.label
              )}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
