import { MenuManager } from "../staff/menu-manager";
import { BRAND } from "@brand/config";
import { requireRolePage } from "../lib/auth/server";
import { loadMenu } from "../lib/menu";
import { toEditorMenu } from "../lib/menu-edit";
import { getStore } from "../lib/store";

export const metadata = { title: "Menu & prices" };

export default async function OwnerMenuPage() {
  await requireRolePage("owner", "/owner/menu");
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Menu &amp; prices</h1>
      <p className="mb-6 mt-1 text-sm text-muted">
        Add and change dishes, or switch one off when you run out. Customers see
        changes the next time they open or reload the menu. Orders already
        placed keep what was ordered and its price. Prices{" "}
        {BRAND.region.tax.included ? "include" : "are before"}{" "}
        {BRAND.region.tax.name}.
      </p>
      <MenuManager menu={toEditorMenu(await loadMenu(getStore()))} />
    </>
  );
}
