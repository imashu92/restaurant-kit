import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site-url";

describe("resolveSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and drops a trailing slash", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://corner-kitchen.example/",
        VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app",
      }),
    ).toBe("https://corner-kitchen.example");
  });
  it("falls back to Vercel's production domain", () => {
    expect(
      resolveSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "my-restaurant.vercel.app",
      }),
    ).toBe("https://my-restaurant.vercel.app");
  });
  it("adds https:// to a bare domain", () => {
    expect(
      resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "corner-kitchen.example/" }),
    ).toBe("https://corner-kitchen.example");
    expect(
      resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }),
    ).toBe("http://localhost:3000");
  });
  it("ignores blank values and ends at localhost", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "  " })).toBe(
      "http://localhost:3000",
    );
  });
});
