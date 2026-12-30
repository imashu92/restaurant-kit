# Changelog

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
