# restaurant-kit

Online ordering for a restaurant's own website. Customers browse the menu, order and follow their order live. Staff run the
kitchen from an order board and change prices and sold-out dishes themselves. No commission, no app store.

![Storybook showing the menu and the staff order board in two themes](docs/storybook.png)

**For customers:** menu with search and categories · cart · delivery, takeaway and dine-in by table QR code · booking ahead
and bulk orders · live order tracker · order on WhatsApp · installs on Android like an app.

**For staff:** live order board with sound alerts · menu and price editor · notifications by phone push and Telegram · QR code
printing · separate owner and admin sign-in.

It is a set of React components and ready-made pages for [Next.js](https://nextjs.org), styled with
[Tailwind CSS](https://tailwindcss.com). You bring the name, menu, colours and home page.

## See it

```bash
git clone https://github.com/imashu92/restaurant-kit && cd restaurant-kit
npm install
npm run storybook   # every component, in every theme: http://localhost:6006
npm run example     # a complete working site: http://localhost:3000
```

## Start your site

You need Node.js 22.12 or newer.

1. Copy the [`example`](example) folder to a new project, then `npm install` and `npm run dev`. You have a working shop.
2. Put your details in `src/brand/config.ts` and your dishes in `src/brand/menu.ts`.
3. Pick a theme in `src/app/globals.css` and make the home page yours in `src/app/(shop)/page.tsx`.

The example installs the kit from GitHub (`npm install github:imashu92/restaurant-kit`). **Don't run
`npm install restaurant-kit`:** on npm that name belongs to an unrelated package.

### Adding it to an existing Next.js app

Copy these from `example/`: the two `@brand/*` mappings in `tsconfig.json`; `transpilePackages` and `resolveAlias` in
`next.config.ts`; the three imports in `globals.css`; `src/proxy.ts`; and the routes you want. A route is one line:

```ts
// src/app/api/orders/route.ts
export { POST } from "restaurant-kit/api/orders";
```

Next.js reads settings such as `export const dynamic` only from your own file, so keep them as the example has them.

## Your restaurant in two files

**`src/brand/config.ts`** exports:

| Export             | What it is                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `RESTAURANT`       | Name, tagline, phone, address, opening hours as text                                                     |
| `RESTAURANT_HOURS` | The same hours on a 24-hour clock. Outside them, or after `lastOrder` if you set it, no orders are taken |
| `TAX_RATE`         | `0.08` for 8%                                                                                            |
| `TABLE_COUNT`      | How many table QR codes to print                                                                         |
| `BRAND`            | What is switched on (below)                                                                              |
| `IS_PROD`          | Copy it from the example                                                                                 |

| `BRAND` setting                  | What it does                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------ |
| `id`                             | Prefix for what is saved in the customer's browser. Don't change it later      |
| `region`                         | Currency, tax name, time zone, phone format: `INDIA`, `USA`, `UK`, or your own |
| `orderTypes`, `defaultOrderType` | Any of `delivery`, `takeaway`, `dine_in`                                       |
| `orderTypeLabels`                | Other words for them, such as "Pickup"                                         |
| `maxQty`                         | Most of one dish in an order                                                   |
| `bulk`                           | Booking ahead and bulk orders, or `null` for neither                           |
| `vegMarks`                       | `false` hides the green and red vegetarian marks used in India                 |
| `searchPlaceholder`, `staffLink` | Text in the search box; "Staff sign in" in the footer                          |

**Another country?** Copy a preset and change it. Every field is explained in [`src/lib/region.ts`](src/lib/region.ts).

```ts
region: { ...USA, currency: "CAD", locale: "en-CA", timeZone: "America/Toronto" },
```

**Prices are whole numbers:** cents in the US (`1450` is $14.50), pence in the UK, whole rupees in India. Sums are always exact.

**`src/brand/menu.ts`** exports `CATEGORIES`, `MENU` and `MENU_BY_ID`. Give a dish an `image` for a photo, or leave it out and
the kit draws one from `art`. For a dish in several sizes, make one item per size with the same `pack.dish`; packs are what
count towards a bulk order.

## Make your own theme

A theme is ten colours and a heading font. Put this in your `globals.css` in place of the theme import:

```css
:root {
  --font-display: Georgia, serif;
  --color-canvas: #f7f8fb;
  --color-canvas-dark: #e9ecf4;
  --color-ink: #171b2b;
  --color-muted: #5a6075;
  --color-line: #d9deea;
  --color-primary: #2743b8;
  --color-primary-dark: #1c328c;
  --color-accent: #ffb84d;
  --color-accent-ink: #6b4300;
  --color-success: #2a6c2d;
}
```

Set `--font-body` to change the text font. Keep text readable: `primary` carries white text, and `muted` sits on `canvas`.
Icons come from [react-icons](https://react-icons.github.io/react-icons/).

## Try it on your phone

Run `npm run dev`, then open the "Network" address it prints on a phone on the same Wi-Fi. If the page opens but buttons do
nothing, `allowedDevOrigins` is missing from `next.config.ts`: copy it from the example. Phone notifications need `https`, so
test those on a deployed preview.

To keep your own pages phone-friendly, check them in Playwright:

```ts
import { mobileAudit } from "restaurant-kit/testing/mobile-audit";

expect(await page.evaluate(mobileAudit)).toEqual([]);
```

It reports pages wider than the screen, buttons under 44px, cut-off text, and fields that make iPhones zoom in.

## Going live

Any host that runs Next.js works; it is developed on [Vercel](https://vercel.com). Set these as environment variables, never in
the code:

| Setting                                  | Needed?  | What it is                                                                           |
| ---------------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `AUTH_SECRET`                            | Yes      | 16+ random characters that sign staff logins                                         |
| `OWNER_PASSCODE`, `ADMIN_PASSCODE`       | Yes      | 6+ characters each. Without them nobody can sign in                                  |
| A database: Firebase **or** Upstash      | Yes      | Without one, orders disappear when the server restarts                               |
| `NEXT_PUBLIC_SITE_URL`                   | Yes      | `https://your-site.example`                                                          |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional | New orders in a Telegram chat                                                        |
| `ORDER_WEBHOOK_URL`                      | Optional | Sends each new order, including the customer's phone and address, to your own system |

**Firebase** (live updates and phone notifications):

1. Create a project and add a web app. Turn on Firestore and Anonymous sign-in.
2. Publish `firestore.rules` and `firestore.indexes.json` from the example. **The rules keep customers' phone numbers and
   addresses private:** publish them before taking orders.
3. Set `FIREBASE_SERVICE_ACCOUNT` to the service account JSON, and `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`,
   `_PROJECT_ID`, `_MESSAGING_SENDER_ID`, `_APP_ID` and `_VAPID_KEY` from the web app's settings.

**Upstash Redis** (simpler; pages check for updates every few seconds): set `KV_REST_API_URL` and `KV_REST_API_TOKEN`.

## What it doesn't do

- **Online payment.** Customers pay on delivery or at the counter. `src/lib/payments.ts` marks where a provider would go.
- **Delivery areas and fees.** Any address is accepted, with no charge added.
- **Other languages.** Dates and money follow your region; the wording is English.
- **Adding dishes without code.** Staff change names, prices, descriptions and sold-out; new dishes go in `menu.ts`.
- **Different hours per day.** One set of opening hours covers the week; staff can pause orders on a day off.
- **Strong rate limiting.** The built-in limit is per server. Put a firewall in front of a busy site.

You are responsible for your own tax, food labelling and privacy rules.

## What's in the box

| Import from                                  | What you get                                                        |
| -------------------------------------------- | ------------------------------------------------------------------- |
| `restaurant-kit/shop/*`                      | Cart, menu, checkout, order tracker, header, footer, WhatsApp order |
| `restaurant-kit/staff/*`                     | Order board, menu editor, sign-in                                   |
| `restaurant-kit/ui/*`                        | Dish pictures, cooking pot, veg mark, spice level, install button   |
| `restaurant-kit/pages/*`, `/api/*`           | Ready-made pages and API routes                                     |
| `restaurant-kit/live/*`, `/notifications/*`  | Live updates, push, notification centre                             |
| `restaurant-kit/lib/*`                       | Orders, money, regions, scheduling, sign-in, storage                |
| `restaurant-kit/styles.css`, `/themes/*.css` | Styles and themes                                                   |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [MIT](LICENSE).
