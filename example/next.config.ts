import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run dev` only: lets a phone on the same Wi-Fi use this computer's address. Without it the page opens but
  // no button works, because Next.js blocks its scripts for other devices.
  allowedDevOrigins: Object.values(networkInterfaces())
    .flat()
    .flatMap((i) => (i?.family === "IPv4" && !i.internal ? [i.address] : [])),
  poweredByHeader: false,
  serverExternalPackages: ["firebase-admin"],
  reactStrictMode: true,
  // restaurant-kit ships TypeScript source and reads this brand's details and menu from @brand/*.
  // tsconfig.json holds the same two mappings.
  transpilePackages: ["restaurant-kit"],
  turbopack: {
    root: import.meta.dirname,
    resolveAlias: {
      "@brand/config": "./src/brand/config.ts",
      "@brand/menu": "./src/brand/menu.ts",
    },
  },
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Staff and API responses must never be cached by CDNs or browsers.
        source: "/(owner|admin|api)/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
