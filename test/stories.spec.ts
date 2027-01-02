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
  await page.getByRole("button", { name: "Edit Hot Pepperoni" }).click();
  const price = page.getByRole("dialog").getByLabel("Price ($)");
  await expect(price).toHaveValue("16.95");
  await price.fill("17.5");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Hot Pepperoni" }),
  ).toContainText("$17.50");
});

const MENU_PAGE = "/iframe.html?id=shop-menu--whole-page&viewMode=story";
const EDITOR =
  "/iframe.html?id=staff-menu-editor--menu-and-prices&viewMode=story";

test("a dish with choices is ordered with the keyboard", async ({ page }) => {
  await page.goto(MENU_PAGE);
  await expect(
    page.getByRole("listitem").filter({ hasText: "Your Own Pizza" }),
  ).toContainText("from $12.50");
  const open = page.getByRole("button", { name: "Add Your Own Pizza" });
  await open.press("Enter");
  const sheet = page.getByRole("dialog", {
    name: "Choices for Your Own Pizza",
  });

  // The button says what is missing and goes there.
  await sheet.getByRole("button", { name: "Choose a size" }).press("Enter");
  await expect(sheet.getByLabel("Small, 10 inch")).toBeFocused();
  await page.keyboard.press("Space");
  await sheet.getByRole("button", { name: /^Crust/ }).press("Enter");
  await page.keyboard.press("Space");
  for (const name of ["Mushrooms", "Black olives", "Roast peppers"])
    await sheet.getByLabel(name).check();
  // Three is the most.
  await expect(sheet.getByLabel("Pepperoni")).toBeDisabled();
  await sheet.getByLabel("Mushrooms").uncheck();
  await sheet.getByLabel("Pepperoni").check();
  await expect(sheet).toContainText("$17.75");
  await sheet.getByRole("button", { name: "Add to cart" }).press("Enter");
  await expect(sheet).toBeHidden();

  // Another way of having it is another line.
  await page.getByRole("button", { name: "Add Your Own Pizza" }).click();
  await sheet.getByLabel("Large, 16 inch").check();
  await sheet.getByLabel("Thin").check();
  await sheet.getByRole("button", { name: "Add to cart" }).click();
  await page
    .getByRole("button", { name: /2 Your Own Pizza in your cart/ })
    .click();
  const cart = page.getByRole("dialog", { name: "Your cart" });
  await expect(cart.getByRole("listitem")).toHaveCount(2);
  const first = cart.getByRole("listitem").first();
  await expect(first).toContainText("Black olives · Roast peppers · Pepperoni");
});

test("a double tap on 'Add to cart' doesn't reach what is under the sheet", async ({
  page,
}) => {
  await page.goto(MENU_PAGE);
  await page.getByRole("button", { name: "Add Your Own Pizza" }).click();
  const sheet = page.getByRole("dialog", {
    name: "Choices for Your Own Pizza",
  });
  await sheet.getByLabel("Small, 10 inch").check();
  await sheet.getByLabel("Thin").check();
  const box = (await sheet
    .getByRole("button", { name: "Add to cart" })
    .boundingBox())!;
  await page.evaluate(() =>
    document.addEventListener("click", (e) => {
      if ((e.target as Element).closest("a, button"))
        document.body.dataset.reached = "yes";
    }),
  );
  // The right-hand end, over the WhatsApp link.
  const at = [box.x + box.width - 40, box.y + box.height / 2] as const;
  await page.mouse.click(...at);
  await expect(sheet).toBeHidden();
  await page.evaluate(() => delete document.body.dataset.reached);
  await page.mouse.click(...at);
  expect(await page.evaluate(() => document.body.dataset.reached)).toBe(
    undefined,
  );
  await expect(
    page.getByRole("button", { name: "1 Your Own Pizza in your cart" }),
  ).toBeVisible();
  // Only for a moment.
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /View cart/ }).click();
  await expect(page.getByRole("dialog", { name: "Your cart" })).toBeVisible();
});

test("a very long word in a dish's name doesn't widen the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(MENU_PAGE);
  await page
    .getByRole("heading", { name: "Margherita" })
    .evaluate((h) => (h.textContent = "Mediterraneanfarmhousespecial"));
  // Not `innerWidth`: a phone zooms out to fit a page that is too wide.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("a dish that left the menu has to go before checkout", async ({
  page,
}) => {
  await page.goto(
    "/iframe.html?id=shop-cart--something-changed&viewMode=story",
  );
  const cart = page.getByRole("dialog", { name: "Your cart" });
  await expect(cart.getByRole("alert")).toContainText("No longer on the menu");
  const checkout = cart.getByRole("button", { name: "Continue to checkout" });
  await expect(checkout).toBeDisabled();
  await cart.getByRole("button", { name: /^Take out/ }).click();
  await expect(checkout).toBeEnabled();
  await expect(cart).toContainText("Margherita");
});

test("staff add a dish with a photo, sizes and choices, and take it off again", async ({
  page,
}) => {
  page.on("dialog", (d) => d.accept());
  await page.goto(EDITOR);
  await page.getByRole("button", { name: "Add a dish" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name").fill("Calzone");
  // Has to be picked, or a meat dish could end up under "Veg".
  await expect(form.getByLabel("Veg or non-veg")).toHaveValue("");
  await form.getByLabel("Veg or non-veg").selectOption("Veg");
  await form.getByLabel("Comes in several sizes").check();
  await form.getByLabel("Size", { exact: true }).fill("Regular");
  await form.getByLabel("Price ($)").fill("11");
  await form.getByRole("button", { name: "Add a size" }).click();
  await form.getByLabel("Size", { exact: true }).last().fill("Large");
  await form.getByLabel("Price ($)").last().fill("15.5");
  await form.getByLabel(/^Extra toppings/).check();
  // Something that only looks like a photo is refused.
  const file = form.getByLabel("Choose a photo");
  await file.setInputFiles({
    name: "dish.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("not a photo"),
  });
  await expect(form.getByRole("alert")).toContainText("can't be read");
  await file.setInputFiles("docs/phones.png");
  await expect(form.getByAltText("Calzone")).toBeVisible();
  await form.getByRole("button", { name: "Add to the menu" }).click();
  await expect(form).toBeHidden();

  const row = page.getByRole("listitem").filter({ hasText: "Calzone" }).first();
  await expect(row).toContainText("from $11.00");
  await row.getByRole("switch", { name: "Calzone, Regular available" }).click();
  await expect(row).toContainText("$15.50");
  await row.getByRole("button", { name: "Edit Calzone" }).click();
  await expect(form.getByAltText("Calzone")).toBeVisible();
  await form.getByRole("button", { name: "Take off the menu" }).click();
  await page.getByRole("button", { name: "Bring back Calzone" }).click();
  await expect(row.getByRole("button", { name: "Edit Calzone" })).toBeVisible();
});

test("staff forms hand focus back, and quick taps end on the last one", async ({
  page,
}) => {
  await page.goto(EDITOR);
  const edit = page.getByRole("button", { name: "Edit Margherita" });
  await edit.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();

  // The first change takes longest; the second must still win.
  await page.evaluate(() => {
    const real = window.fetch;
    let n = 0;
    window.fetch = async (...args) => {
      if (n++ === 0) await new Promise((r) => setTimeout(r, 600));
      return real(...args);
    };
  });
  const pizza = page.getByRole("switch", { name: "Margherita available" });
  await pizza.click();
  await expect(pizza).not.toBeChecked();
  await pizza.click();
  await expect(pizza).toBeChecked();
  await page.waitForTimeout(900);
  await expect(pizza).toBeChecked();

  // Leaving unsaved work behind takes a yes.
  await page.getByRole("tab", { name: "Categories" }).click();
  await page.getByLabel("Name", { exact: true }).first().fill("Pies");
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("tab", { name: "Dishes" }).click();
  await expect(page.getByLabel("Name", { exact: true }).first()).toHaveValue(
    "Pies",
  );
});

test("staff find the dishes without a photo and add one from the list", async ({
  page,
}) => {
  await page.goto(EDITOR);
  const filter = page.getByRole("button", { name: /^Missing photos/ });
  const add = page.getByRole("button", { name: /^Add a photo of/ });
  await expect(filter).toBeVisible();
  const missing = await add.count();
  expect(missing).toBeGreaterThan(0);
  await expect(filter).toHaveText(`Missing photos (${missing})`);
  await expect(page.getByText("No photo", { exact: true })).toHaveCount(
    missing,
  );
  await filter.click();
  await expect(page.getByRole("button", { name: /^Edit/ })).toHaveCount(
    missing,
  );

  const name = (await add.first().getAttribute("aria-label"))!.slice(15);
  await add.first().click();
  const form = page.getByRole("dialog");
  for (const part of [
    form.getByText("Choose a photo"),
    form.getByRole("button", { name: "Close" }),
    form.getByRole("button", { name: "Save changes" }),
  ])
    await expect(part).toBeInViewport({ ratio: 1 });
  await form.getByLabel("Choose a photo").setInputFiles("docs/phones.png");
  await expect(form.getByAltText(name)).toBeVisible();
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form).toBeHidden();
  await expect(filter).toHaveText(`Missing photos (${missing - 1})`);
  await filter.click();
  const photo = page
    .getByRole("button", { name: `Change the photo of ${name}` })
    .getByRole("img", { includeHidden: true });
  await expect
    .poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth))
    .toBeGreaterThan(0);
});

test("staff change choices, categories and the order", async ({ page }) => {
  await page.goto(EDITOR);
  await page.getByRole("button", { name: "Change the order" }).click();
  await page.getByRole("button", { name: "Move Margherita down" }).click();
  await page.getByRole("button", { name: "Save the order" }).click();
  await expect(page.getByRole("status")).toContainText("Saved the order");
  await expect(
    page.getByRole("button", { name: /^Edit/ }).first(),
  ).toHaveAccessibleName("Edit Hot Pepperoni");

  await page.getByRole("tab", { name: "Choices" }).click();
  await page.getByRole("button", { name: "Edit Crust" }).click();
  const form = page.getByRole("dialog");
  await expect(form).toContainText("1 dish has this list");
  await form.getByRole("button", { name: "Add an option" }).click();
  await form.getByLabel("Option", { exact: true }).last().fill("Gluten-free");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("switch", { name: "Crust, Gluten-free available" }),
  ).toBeVisible();

  await page.getByRole("tab", { name: "Categories" }).click();
  // Only an empty category can go.
  await expect(page.getByRole("button", { name: "Remove Pizza" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Add a category" }).click();
  await page.getByLabel("Name", { exact: true }).last().fill("Desserts");
  await page.getByRole("button", { name: "Move Desserts up" }).click();
  await page.getByRole("button", { name: "Save categories" }).click();
  await expect(page.getByRole("status")).toContainText("Saved the categories");
  await expect(page.getByLabel("Name", { exact: true }).nth(2)).toHaveValue(
    "Desserts",
  );
});
