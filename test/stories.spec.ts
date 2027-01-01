import { existsSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mobileAudit } from "../src/testing/mobile-audit.mjs";

const INDEX = "storybook-static/index.json";
if (!existsSync(INDEX)) throw new Error("Run npm run storybook:build first.");
const entries = Object.values(
  JSON.parse(readFileSync(INDEX, "utf8")).entries as Record<
    string,
    { id: string; type: string }
  >,
);
const stories = entries.filter((e) => e.type === "story");
const docs = entries.filter((e) => e.type === "docs");

const PRIMARY = { chilli: "#b3261e", forest: "#0f5a43" };

for (const [theme, primary] of Object.entries(PRIMARY))
  for (const { id } of stories)
    test(`${theme}: ${id}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      // a11y.manual stops Storybook's own axe run, which would collide with the one below.
      await page.goto(
        `/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};a11y.manual:!true`,
      );
      await expect(page.locator("#storybook-root > *").first()).toBeVisible();
      await expect(page.locator(".sb-errordisplay")).toBeHidden();
      expect(
        await page
          .locator("#storybook-root")
          .evaluate((el) =>
            getComputedStyle(el).getPropertyValue("--color-primary").trim(),
          ),
      ).toBe(primary);
      expect(errors).toEqual([]);

      const { violations } = await new AxeBuilder({ page })
        .include("#storybook-root")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(
        violations
          .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
          .map((v) => `${v.id}: ${v.nodes[0]?.html}`),
      ).toEqual([]);
      // Common Android widths; 320 is also what a 640px screen looks like at 200% zoom.
      for (const width of [320, 360, 384, 412]) {
        await page.setViewportSize({ width, height: 740 });
        await page.waitForTimeout(100);
        expect(await page.evaluate(mobileAudit), `${width}px wide`).toEqual([]);
      }
    });

for (const { id } of docs)
  test(`docs: ${id}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/iframe.html?id=${id}&viewMode=docs`);
    await expect(page.locator("#storybook-docs h1")).toHaveCount(1);
    // Every component's page has code to copy.
    if (/^(shop|staff|ui)-/.test(id))
      await expect(page.locator("#storybook-docs pre").first()).toBeVisible();
    // Links between pages must lead somewhere.
    const targets = await page
      .locator('#storybook-docs a[href*="?path="]')
      .evaluateAll((links) =>
        links.map((a) => a.getAttribute("href")!.split("/").at(-1)),
      );
    for (const target of targets)
      expect(entries.map((e) => e.id)).toContain(target);
    expect(errors).toEqual([]);
  });

test("a demo order can be moved along by staff", async ({ page }) => {
  await page.goto("/iframe.html?id=staff-order-board--orders&viewMode=story");
  const card = page.locator("li.card").filter({ hasText: "#128" });
  await card.getByRole("button", { name: "Accept order" }).click();
  await page.getByRole("tab", { name: /In kitchen/ }).click();
  await expect(
    card.getByRole("button", { name: "Start cooking" }),
  ).toBeVisible();
});

test("staff stay on their tab and are told about new orders", async ({
  page,
}) => {
  await page.goto("/iframe.html?id=staff-order-board--orders&viewMode=story");
  await page.getByRole("tab", { name: /In kitchen/ }).click();
  await page.getByRole("button", { name: "2 new orders waiting" }).click();
  await expect(page.getByRole("tab", { name: /^New/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  // The booking for later comes after the order for now.
  await expect(page.locator("li.card").first()).toContainText("#128");
  await page.getByRole("button", { name: "Pause orders" }).click();
  await expect(
    page.getByRole("button", { name: "Rest of today" }),
  ).toBeVisible();
});

test("a price is edited in dollars and cents", async ({ page }) => {
  await page.goto(
    "/iframe.html?id=staff-menu-editor--menu-and-prices&viewMode=story",
  );
  const row = page.locator("li").filter({ hasText: "Hot Pepperoni" });
  await row.getByRole("button", { name: "Edit" }).click();
  await expect(row.getByLabel("Price ($)")).toHaveValue("16.95");
  await row.getByLabel("Price ($)").fill("17.5");
  await row.getByRole("button", { name: "Save changes" }).click();
  await expect(row).toContainText("$17.50");
});
