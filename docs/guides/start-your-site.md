# Start your site

You need [Node.js](https://nodejs.org) 22.12 or newer, and someone who is comfortable editing a few files.

## 1. Copy the example

```bash
git clone https://github.com/imashu92/restaurant-kit
cp -r restaurant-kit/example my-restaurant
cd my-restaurant
npm install
npm run dev
```

Open http://localhost:3000. You have a working shop with a made-up menu. Staff sign in at `/login`; on your own computer the
passcode is `owner123`.

**Don't run `npm install restaurant-kit`:** on npm that name belongs to an unrelated package. The example already installs the
right one from GitHub.

## 2. Put in your restaurant

**`src/brand/config.ts`** holds your details:

| Export             | What it is                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `RESTAURANT`       | Name, tagline, phone, address, opening hours as text                                                     |
| `RESTAURANT_HOURS` | The same hours on a 24-hour clock. Outside them, or after `lastOrder` if you set it, no orders are taken |
| `TAX_RATE`         | `0.08` for 8%                                                                                            |
| `TABLE_COUNT`      | How many table QR codes to print                                                                         |
| `BRAND`            | What is switched on (below)                                                                              |
| `IS_PROD`          | Leave it as it is                                                                                        |

| `BRAND` setting                  | What it does                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------ |
| `id`                             | Prefix for what is saved in the customer's browser. Don't change it later      |
| `region`                         | Currency, tax name, time zone, phone format: `INDIA`, `USA`, `UK`, or your own |
| `orderTypes`, `defaultOrderType` | Any of `delivery`, `takeaway`, `dine_in`                                       |
| `orderTypeLabels`                | Other words for them, such as "Pickup"                                         |
| `maxQty`                         | Most of one dish in an order                                                   |
| `bulk`                           | Booking ahead and bulk orders, or `null` for neither                           |
| `vegMarks`                       | The green and red vegetarian marks used in India. Shown unless this is `false` |
| `searchPlaceholder`, `staffLink` | Text in the search box; "Staff sign in" in the footer                          |

**`src/brand/menu.ts`** holds your dishes:

```ts
{
  id: "margherita", // never change it: orders and sold-out marks use it
  name: "Margherita",
  category: "pizza", // an id from CATEGORIES
  description: "Tomato, fresh mozzarella and basil.",
  price: 1450, // $14.50: see below
  veg: true,
  spice: 0, // 0 to 3
  serves: "Serves 1–2",
  tag: "Bestseller", // optional
  art: "pizza", // the drawing shown until there is a photo
  image: "/menu/margherita.jpg", // optional: a photo in public/menu
},
```

- **Prices are whole numbers:** cents in the US (`1450` is $14.50), pence in the UK, whole rupees in India. Sums are always exact.
- **Sizes, extras, photos?** See [Build your menu](https://github.com/imashu92/restaurant-kit/blob/main/docs/guides/build-your-menu.md). Staff can add all of it at `/owner/menu` too.

## 3. Make the home page yours

`src/app/(shop)/page.tsx` is your home page: change anything. The rest of the site comes from the kit. Pick a theme in
`src/app/globals.css`, or make your own.

## 4. Try it on your phone

Run `npm run dev` and open the "Network" address it prints on a phone on the same Wi-Fi. If the page opens but buttons do nothing,
`allowedDevOrigins` is missing from `next.config.ts`: copy it from the example.

## Adding it to a Next.js site you already have

Copy these from the [example](https://github.com/imashu92/restaurant-kit/tree/main/example):

- the two `@brand/*` mappings in `tsconfig.json`
- `transpilePackages` and `resolveAlias` in `next.config.ts`
- the three imports in `globals.css`
- `src/proxy.ts`, which keeps customers out of the staff pages
- the pages and routes you want. Each is one line:

```ts
// src/app/api/orders/route.ts
export { POST } from "restaurant-kit/api/orders";
```

Next.js reads settings such as `export const dynamic` only from your own file, so keep them as the example has them.

## Keep your own pages easy to use on a phone

`mobileAudit` finds pages wider than the screen, buttons under 44px, cut-off text, and fields that make iPhones zoom in. Use it in a
[Playwright](https://playwright.dev) test:

```ts
import { mobileAudit } from "restaurant-kit/testing/mobile-audit";

expect(await page.evaluate(mobileAudit)).toEqual([]);
```
