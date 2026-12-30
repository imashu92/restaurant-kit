/**
 * PAYMENTS — PLACEHOLDER (intentionally not integrated yet).
 *
 * Today every order is "pay at counter": payment.status starts as "pending" and the owner
 * marks it "paid" when they collect cash/UPI. To add online payments later:
 *   1. Implement PaymentProvider below (e.g. Razorpay Orders API for UPI/cards).
 *   2. Add a POST /api/payments/webhook route that verifies the provider signature and
 *      sets order.payment.status = "paid".
 *   3. Flip ONLINE_PAYMENTS_ENABLED and extend Order["payment"]["method"] in lib/orders.ts.
 *   4. The checkout page already renders a disabled "Pay online" option that reads this flag.
 */
export const ONLINE_PAYMENTS_ENABLED = false;

export interface PaymentProvider {
  name: string;
  /** Create a provider-side payment for an order; return what the client needs to complete it. */
  createPayment(order: {
    id: string;
    total: number;
  }): Promise<{ providerRef: string; clientToken: string }>;
  /** Verify a webhook request from the provider. */
  verifyWebhook(
    rawBody: string,
    signature: string,
  ): Promise<{ orderId: string; paid: boolean } | null>;
}

export const getPaymentProvider = (): PaymentProvider | null => null;
