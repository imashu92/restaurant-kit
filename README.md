# restaurant-kit

Online ordering for a restaurant's own website. Customers browse the menu, order and follow their order live. Staff run the
kitchen from an order board and change the menu themselves. No commission, no app store.

**[See it live](https://imashu92.github.io/restaurant-kit/)**: order something, then be the kitchen and accept it. It runs in your
browser and sends nothing.

![Four phone screens: the menu, checkout, the order tracker and the staff order board](docs/phones.png)

**For customers:** menu with search and categories · sizes, extras and other choices · cart · delivery, takeaway and dine-in by table QR code · booking ahead
and bulk orders · live order tracker · order on WhatsApp · installs on Android like an app.

**For staff:** live order board with sound alerts · pause orders · menu editor with photos, sizes and choices · notifications by phone push and
Telegram · QR code printing · separate owner and admin sign-in.

## Is this for you?

| A good fit                                                              | Not yet                                                 |
| ----------------------------------------------------------------------- | ------------------------------------------------------- |
| One restaurant that wants orders on its own site                        | Several branches with their own menus                   |
| Customers pay at the counter or on delivery                             | You need online payment                                 |
| Someone on your side can edit a few files and put a Next.js site online | You want to sign up and be done, without touching files |

It is a set of React components and ready-made pages for [Next.js](https://nextjs.org), styled with
[Tailwind CSS](https://tailwindcss.com). You bring the name, menu, colours and home page.

## Start your site

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/imashu92/restaurant-kit
cp -r restaurant-kit/example my-restaurant
cd my-restaurant && npm install && npm run dev
```

That is a complete, working shop at http://localhost:3000. Then:

1. [Put in your restaurant](docs/guides/start-your-site.md): name, hours, menu and prices. Also covers adding the kit to a site
   you already have.
2. [Build your menu](docs/guides/build-your-menu.md): sizes, choices, photos, and what staff can change themselves.
3. [Make a theme](docs/guides/make-a-theme.md): your colours and font.
4. [Add a country](docs/guides/add-a-country.md): India, the USA and the UK are ready; others take a few lines.
5. [Go live](docs/guides/go-live.md): database, settings, and what to try before customers do.

**Don't run `npm install restaurant-kit`:** on npm that name belongs to an unrelated package. The example installs the right one
from GitHub.

## What it doesn't do

- **Online payment.** Customers pay on delivery or at the counter. `src/lib/payments.ts` marks where a provider would go.
- **Delivery areas and fees.** Any address is accepted, with no charge added.
- **Other languages.** Dates and money follow your region; the wording is English.
- **Meal deals, stock counts and menus by time of day.** A dish is on the menu, sold out, or removed.
- **Separate staff logins.** Everyone with the owner passcode can change the menu, and there is no record of who did.
- **Different hours per day.** One set of opening hours covers the week; staff can pause orders on a day off.
- **Strong rate limiting.** The built-in limit is per server. Put a firewall in front of a busy site.

You are responsible for your own tax, food labelling and privacy rules.

## What's in the box

Each component has a page in the [Storybook](https://imashu92.github.io/restaurant-kit/) with code to copy and its options.

| Import from                                  | What you get                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------- |
| `restaurant-kit/shop/*`                      | Menu, sizes and choices, cart, checkout, order tracker, header, footer, WhatsApp order |
| `restaurant-kit/staff/*`                     | Order board, pause button, menu editor, sign-in                                        |
| `restaurant-kit/ui/*`                        | Dish pictures, sheet, cooking pot, veg mark, spice level, install button               |
| `restaurant-kit/pages/*`, `/api/*`           | Ready-made pages and API routes                                                        |
| `restaurant-kit/live/*`, `/notifications/*`  | Live updates, push, notification centre                                                |
| `restaurant-kit/lib/*`                       | Orders, money, regions, scheduling, sign-in, storage                                   |
| `restaurant-kit/styles.css`, `/themes/*.css` | Styles and themes                                                                      |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and [CHANGELOG.md](CHANGELOG.md) before you update. Licensed under [MIT](LICENSE).
