// The staff gate itself lives in the kit; Next.js needs the list of paths written out here.
export { proxy } from "restaurant-kit/lib/auth/proxy";

export const config = {
  matcher: [
    "/owner/:path*",
    "/admin/:path*",
    "/api/owner/:path*",
    "/api/admin/:path*",
  ],
};
