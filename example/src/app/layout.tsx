import type { Metadata, Viewport } from "next";
import { SITE_URL } from "restaurant-kit/lib/site-url";
import { RESTAURANT } from "@/brand/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${RESTAURANT.name} — ${RESTAURANT.tagline}`,
    template: `%s · ${RESTAURANT.name}`,
  },
  description: RESTAURANT.tagline,
};

export const viewport: Viewport = { themeColor: "#b3261e" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
