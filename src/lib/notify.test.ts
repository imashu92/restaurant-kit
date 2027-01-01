import { expect, it } from "vitest";
import { publicOrderFromDoc, toPublicDoc } from "./firebase/convert";
import { orderMessage } from "./notify";
import type { Order } from "./orders";

const order: Order = {
  id: "x",
  number: 7,
  status: "placed",
  type: "takeaway",
  customer: { name: "Asha", phone: "9876543210" },
  lines: [
    {
      itemId: "paneer-roll",
      name: "Paneer Roll",
      veg: false,
      unitPrice: 240,
      qty: 2,
      size: { id: "large", name: "Large" },
      choices: [
        { id: "extras/x", list: "Extras", name: "Salt & <pepper>", price: 60 },
      ],
    },
    // Placed before dishes had choices.
    { itemId: "naan", name: "Naan", veg: true, unitPrice: 45, qty: 1 },
  ],
  subtotal: 525,
  tax: 26,
  total: 551,
  payment: { method: "pay_at_counter", status: "pending" },
  history: [{ kind: "placed", at: "2027-01-01T10:00:00.000Z" }],
  createdAt: "2027-01-01T10:00:00.000Z",
  updatedAt: "2027-01-01T10:00:00.000Z",
};

it("tells staff on Telegram what was picked", () => {
  expect(orderMessage(order)).toContain(
    "• 2 × Paneer Roll\n   <i>Large · Salt &amp; &lt;pepper&gt;</i>\n• 1 × Naan\n",
  );
});

it("keeps the choices in Firestore's copy of the order", () => {
  expect(publicOrderFromDoc(toPublicDoc(order)).lines).toEqual(order.lines);
});
