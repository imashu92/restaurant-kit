import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site-url";

describe("resolveSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and drops a trailing slash", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://handihouse.in/",
        VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app",
      }),
    ).toBe("https://handihouse.in");
  });
  it("falls back to Vercel's production domain", () => {
    expect(
      resolveSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "my-restaurant.vercel.app",
      }),
    ).toBe("https://my-restaurant.vercel.app");
  });
  it("adds https:// to a bare domain", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "handihouse.in/" })).toBe(
      "https://handihouse.in",
    );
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
