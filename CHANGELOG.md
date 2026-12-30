# Changelog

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
- Themes: `handi-house` → `chilli`, `biryani` → `forest`. The body font variable is `--font-body`.
- `ui/handi` is `ui/cooking-pot`.
- Staff sign in once more after the update (the cookie was renamed).

Fixed: text on sold-out dishes and green messages is easier to read; closing times after midnight work.
