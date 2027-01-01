# Changelog

## 0.4.1

Mostly documentation: every component has its own Storybook page with its options and code to copy, and there are guides for
starting a site, themes, countries and going live. Sites don't need this update.

Fixed: a restaurant name of about 13 letters was cut off in the header after scanning a table's QR code.

## 0.4.0

Sites stop taking orders while the restaurant is closed. **After updating, each site needs two small changes:**

- Add `src/app/api/owner/ordering/route.ts`: `export { PATCH } from "restaurant-kit/api/owner-ordering";`. Without it, staff
  can't pause orders.
- In the shop layout, load `loadOrdering(getStore(), RESTAURANT_HOURS, { tolerant: true })`, pass it to `CartProvider` as
  `ordering`, and put `<OrderingNotice />` under the header (see `example/`). Without this the server still refuses orders
  while closed, but customers only find out at the end.

New:

- `RESTAURANT_HOURS.lastOrder` (optional): when the kitchen stops, if that is before closing time.
- Orders are refused outside those hours. Sites with `BRAND.bulk` still take bookings for later.
- Staff can pause orders for 30 minutes, 1 hour or the rest of the day, and can take orders for an hour after closing.
- Name and phone are optional for guests at a table. `order.customer.name` and `.phone` can now be empty.
- A full restaurant on one Wi-Fi can order: 60 orders per address in 10 minutes, and 10 per table or phone number.
- Staff see the order that has waited longest first, and stay on their tab when a new order arrives.
- The cart button shows the amount to pay, tax included. `menuTotal` is gone; use `totals.total`.
- `Store` has two new methods, `getOrderingOverride` and `setOrderingOverride`, for anyone with their own storage.

## 0.3.0

Better on phones. Nothing was renamed.

- Everything you tap is at least 44px. Staff tabs all fit on a phone screen without scrolling.
- Checkout and menu show dish names and descriptions in full; the size at the end used to be cut off at checkout.
- `mobileAudit` (`restaurant-kit/testing/mobile-audit`) checks these rules in your own Playwright tests.
- **Copy `allowedDevOrigins` from `example/next.config.ts` into your site.** Without it, a site opened on a phone during
  `npm run dev` shows up but no button works.

## 0.2.0

Ready for restaurants anywhere, with a Storybook and an example site. Sites on 0.1 need these changes:

- `BRAND.region` is required: `INDIA`, `USA`, `UK` or your own, from `restaurant-kit/lib/region`.
- `bucket` on a menu item is now `pack`. `BRAND.bulk.minBuckets` is `minPacks`, and `bulk.unit` holds your word for it.
  In the cart, `buckets` is `packs`.
- `formatINR` is `formatMoney`.
- Colours: `cream` → `canvas`, `sand` → `canvas-dark`, `spice` → `primary`, `spice-dark` → `primary-dark`,
  `saffron` → `accent`, `saffron-ink` → `accent-ink`, `leaf` → `success`.
- The two themes are now called `chilli` and `forest`. The body font variable is `--font-body`.
- `ui/handi` is `ui/cooking-pot`.
- Staff sign in once more after the update (the cookie was renamed).

Fixed: text on sold-out dishes and green messages is easier to read; closing times after midnight work.
