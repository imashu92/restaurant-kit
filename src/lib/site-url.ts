/**
 * The public address of the site, for links search engines and link previews see.
 * NEXT_PUBLIC_SITE_URL wins (set it to the final domain); otherwise Vercel's production domain,
 * so a missing setting never puts "localhost" into sitemaps or WhatsApp previews.
 */
export function resolveSiteUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  // A bare domain ("corner-kitchen.example") gets https://, or new URL() in the layout would fail the build.
  if (explicit) return withScheme(explicit);
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel)
    return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

function withScheme(value: string): string {
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return url.replace(/\/+$/, "");
}

export const SITE_URL = resolveSiteUrl();
