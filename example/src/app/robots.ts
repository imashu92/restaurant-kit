import type { MetadataRoute } from "next";
import { SITE_URL } from "restaurant-kit/lib/site-url";

/** Keeps staff pages and API addresses out of search engines. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/owner", "/admin", "/login"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
