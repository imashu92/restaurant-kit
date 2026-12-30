import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutForm } from "../shop/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link
        href="/#menu"
        className="text-sm font-medium text-primary hover:underline"
      >
        ← Back to menu
      </Link>
      <h1 className="mb-6 mt-2 font-display text-3xl font-semibold">
        Checkout
      </h1>
      <CheckoutForm />
    </main>
  );
}
