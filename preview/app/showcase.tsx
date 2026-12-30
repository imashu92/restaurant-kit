"use client";

import { useState } from "react";
import { OrdersBoard } from "../../src/staff/orders-board";
import { CheckoutForm } from "../../src/shop/checkout-form";
import { Stepper } from "../../src/shop/cart-drawer";
import { useCart } from "../../src/shop/cart-context";
import { MenuBrowser } from "../../src/shop/menu-browser";
import { OrderTracker } from "../../src/shop/order-tracker";
import { SiteFooter } from "../../src/shop/site-footer";
import { Handi } from "../../src/ui/handi";
import { Spice } from "../../src/ui/spice";
import { VegMark } from "../../src/ui/veg-mark";
import type { Order } from "../../src/lib/orders";
import { MENU } from "../brand/menu";

const TOKENS = [
  "bg-cream",
  "bg-sand",
  "bg-line",
  "bg-muted",
  "bg-ink",
  "bg-spice",
  "bg-spice-dark",
  "bg-saffron",
  "bg-saffron-ink",
  "bg-leaf",
];

const ORDER: Order = {
  id: "sample-order",
  number: 128,
  status: "preparing",
  type: "delivery",
  customer: {
    name: "Asha",
    phone: "9000000000",
    address: "12 Sample Street, near the temple",
  },
  scheduledFor: "2027-01-02T14:00:00.000Z",
  bulk: true,
  lines: [
    {
      itemId: "chicken-family",
      name: "Chicken Biryani, Family",
      veg: false,
      unitPrice: 900,
      qty: 10,
    },
  ],
  subtotal: 9000,
  tax: 450,
  total: 9450,
  payment: { method: "pay_on_delivery", status: "pending" },
  createdAt: "2027-01-01T06:00:00.000Z",
  updatedAt: "2027-01-01T06:00:00.000Z",
};

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-muted">{title}</h2>
      {children}
    </div>
  );
}

export function Showcase() {
  const [qty, setQty] = useState(2);
  const { lines, setQty: setCart } = useCart();
  return (
    <>
      <Block title="Colours">
        <ul className="flex flex-wrap gap-2">
          {TOKENS.map((t) => (
            <li key={t} className="text-xs">
              <span
                className={`mb-1 block h-12 w-20 rounded-lg border border-line ${t}`}
              />
              {t.replace("bg-", "")}
            </li>
          ))}
        </ul>
      </Block>
      <Block title="Buttons, field, marks">
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary">Primary</button>
          <button className="btn-outline">Outline</button>
          <button className="btn-ghost">Ghost</button>
          <Stepper qty={qty} onChange={setQty} label="sample" />
          <VegMark veg />
          <VegMark veg={false} />
          <Spice level={3} />
        </div>
        <input className="field" placeholder="Field" aria-label="Field" />
      </Block>
      <Block title="Handi: resting, simmering, open">
        <div className="flex gap-4">
          <Handi state="resting" className="size-24" />
          <Handi state="simmering" className="size-24" />
          <Handi state="open" className="size-24" />
        </div>
      </Block>
      <Block title="Menu">
        <MenuBrowser items={MENU} soldOutIds={["butter-naan"]} />
      </Block>
      <Block title="Checkout">
        {lines.length === 0 && (
          <button
            className="btn-outline"
            onClick={() => setCart("chicken-family", 10)}
          >
            Fill the cart with a bulk order
          </button>
        )}
        <CheckoutForm />
      </Block>
      <Block title="Order tracker">
        <OrderTracker initial={ORDER} />
      </Block>
      <Block title="Staff order board">
        <OrdersBoard
          initialOrders={[
            ORDER,
            { ...ORDER, id: "sample-new", status: "placed" },
          ]}
        />
      </Block>
      <SiteFooter />
    </>
  );
}
