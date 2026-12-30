import type { Metadata } from "next";
import { StaffNav } from "../staff/staff-nav";
import { StaffLiveProvider } from "../live/staff-live";
import { getSession } from "../lib/auth/server";
import { RESTAURANT } from "@brand/config";
import { realtimeEnabled } from "../lib/realtime";

export const metadata: Metadata = {
  title: { default: "Staff", template: "%s · Staff" },
  robots: { index: false },
};

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The proxy already blocked unauthenticated visitors; the session is only read here for the nav.
  const session = await getSession();
  return (
    <StaffLiveProvider realtime={realtimeEnabled()}>
      {session && session.role !== "customer" && (
        <StaffNav role={session.role} name={RESTAURANT.name} />
      )}
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </StaffLiveProvider>
  );
}
