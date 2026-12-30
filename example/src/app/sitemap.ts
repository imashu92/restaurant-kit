import type { MetadataRoute } from "next";
import { SITE_URL } from "restaurant-kit/lib/site-url";

/** The menu is the only page meant for search results; every other page is noindex. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 }];
}
