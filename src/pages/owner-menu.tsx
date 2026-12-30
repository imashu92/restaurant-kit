import { MenuManager } from "../staff/menu-manager";
import { BRAND } from "@brand/config";
import { MENU } from "@brand/menu";
import { requireRolePage } from "../lib/auth/server";
import { loadMenu } from "../lib/menu";
import { getStore } from "../lib/store";

export const metadata = { title: "Menu & prices" };

export default async function OwnerMenuPage() {
  await requireRolePage("owner", "/owner/menu");
  const { items, soldOut, overrides } = await loadMenu(getStore());
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Menu &amp; prices</h1>
      <p className="mb-6 mt-1 text-sm text-muted">
        Change a dish&apos;s name, description or price, or switch it off when
        you run out. Changes go live for customers immediately. Orders already
        placed keep the price they were ordered at. Prices{" "}
        {BRAND.region.tax.included ? "include" : "are before"}{" "}
        {BRAND.region.tax.name}.
      </p>
      <MenuManager
        items={items}
        defaults={MENU}
        initialSoldOut={[...soldOut]}
        initialEdited={Object.keys(overrides)}
      />
      <p className="mt-6 text-xs text-muted">
        To add or remove dishes, change photos or categories, ask your tech
        admin.
      </p>
    </>
  );
}
