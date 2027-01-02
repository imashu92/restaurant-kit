import type { Metadata } from "next";
import { Suspense } from "react";
import { loadMenu } from "restaurant-kit/lib/menu";
import { getStore } from "restaurant-kit/lib/store";
import { MenuBrowser } from "restaurant-kit/shop/menu-browser";
import { TableCapture } from "restaurant-kit/shop/table-capture";
import { InstallButton } from "restaurant-kit/ui/install-button";
import { RESTAURANT } from "@/brand/config";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Staff change the menu during service, so render per request.
export const dynamic = "force-dynamic";

/** The home page is yours: change everything here. The rest of the site comes from the kit. */
export default async function HomePage() {
  const { items, categories } = await loadMenu(getStore(), { tolerant: true });
  return (
    <main className="mx-auto max-w-5xl px-4">
      <Suspense>
        <TableCapture />
      </Suspense>
      <section className="py-12">
        <h1 className="font-display text-5xl">{RESTAURANT.name}</h1>
        <p className="mt-3 text-lg text-muted">{RESTAURANT.tagline}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#menu" className="btn-primary">
            See the menu
          </a>
          <InstallButton />
        </div>
      </section>
      <MenuBrowser items={items} categories={categories} />
    </main>
  );
}
