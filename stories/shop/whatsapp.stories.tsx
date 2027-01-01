import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { computeTotals } from "../../src/lib/money";
import { WhatsAppOrderButton } from "../../src/shop/whatsapp-order";
import { TAX_RATE } from "../../example/src/brand/config";

const lines = [{ name: "Margherita", qty: 2, unitPrice: 1450 }];

/**
 * Opens WhatsApp with the whole order written out, ready to send to the restaurant. **It doesn't place an order in the
 * system:** staff read it in the chat.
 *
 * ```tsx
 * import {
 *   useCartWhatsappOrder,
 *   WhatsAppOrderButton,
 * } from "restaurant-kit/shop/whatsapp-order";
 *
 * const order = useCartWhatsappOrder(); // null while the cart is empty or the restaurant is closed
 * return order && <WhatsAppOrderButton order={order} />;
 * ```
 */
const meta = {
  title: "Shop/WhatsApp order",
  component: WhatsAppOrderButton,
  args: { order: { lines, ...computeTotals(lines, TAX_RATE), table: null } },
} satisfies Meta<typeof WhatsAppOrderButton>;
export default meta;

export const Button: StoryObj<typeof meta> = {};
