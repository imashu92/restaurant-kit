import { CartProvider } from "../../src/shop/cart-context";
import { Showcase } from "./showcase";
import { MENU } from "../brand/menu";
import { TAX_RATE } from "../brand/config";

const THEMES = [
  ["handi-house", "Handi House"],
  ["biryani", "Biryani"],
] as const;

/** Every shared component side by side in each theme: the quickest check that a change suits all brands. */
export default function Preview() {
  return (
    <CartProvider taxRate={TAX_RATE} menu={MENU}>
      <main className="grid lg:grid-cols-2">
        {THEMES.map(([id, name]) => (
          <section
            key={id}
            data-theme={id}
            className="min-w-0 space-y-8 bg-cream p-6 text-ink"
          >
            <h1 className="font-display text-4xl">{name}</h1>
            <Showcase />
          </section>
        ))}
      </main>
    </CartProvider>
  );
}
