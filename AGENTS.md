# AGENTS.md

Shared code for live ordering sites. README.md explains use; CONTRIBUTING.md has the commands and what belongs here.

- Never write a restaurant's name, a currency, a country's rule or a fixed colour into `src/`. Read `BRAND`/`RESTAURANT`
  from `@brand/config`, use `formatMoney` and the colour classes (`bg-primary`, `text-muted`).
- Phones first: write the layout for 320px, then widen it with `sm:`/`lg:`. Tap targets are 44px (`btn`, `tap`, `field` do
  this). Give every new component its own page in `stories/`, with a comment on each option; `npm run test:stories` runs `mobileAudit` on it at 320, 360 and 412px.
- `@brand/*` maps to `test/brand` in unit tests and types, and to `example/src/brand` in Storybook. It is bundled into the
  browser: no secrets.
- Inside `src/`, import by relative path. The app supplies `next`, `react`, `firebase` and so on (peer dependencies).
- Next.js reads `export const dynamic` and the proxy's `config` only from the app's own file, so pages here don't
  set them: the app's one-line route file must.
- Prices, totals, dates and bulk rules are decided on the server (`src/api/orders.ts`). The browser's checks are a courtesy.
- Amounts are integers in the region's price unit. Convert only at the edges: `formatMoney`, `priceFromInput`, `priceToInput`.
- Whether orders are taken now is decided by `lib/opening.ts` on the server, never by the customer's clock.
- Guests at a table may leave out name and phone: join the parts that exist with `joinParts`, never print them blindly.
- Phone, address and push tokens are private: only `orderPrivate/*` in Firestore, never in `toPublicOrder`/`toPublicDoc`.
- Never poll Firestore: reads are billed. Live screens share one listener per area (`src/live`).
- Orders booked ahead must stay on the staff board until their day: `lib/store/board.ts` and `live/staff-live.tsx`.
- `firestore.rules` is copied to `example/`; change both. Every site must republish them.
- Guides live once, in `docs/guides`: GitHub shows them and Storybook reads them. `test/docs.test.ts` checks the imports in
  every example.
- Renaming an export, setting or colour breaks the sites: list it in CHANGELOG.md and raise the middle version number.

## How work gets done

- One plan the owner approves, then build and test, then a pull request into `develop`. The owner merges it.
- `main` is the released version, which sites install. It changes only through a pull request from `develop`, merged by the owner. Never push to either directly.
- Ask before deciding anything about prices, discounts, payments, personal data, access, or what is hard to undo. Decide the
  rest and list it in the pull request.
- Every pull request has: Summary, Tests run, Choices I made, Not tested, After merging.
- **Everything here can be read by anyone**, pull requests included. Leave out business names, contact details and plans.
- Read `docs/playbook.md` before a task and add a dated entry after it. Approved plans are in `docs/specs/`.
- In Claude Code, the maintainer's `si-software-kit` plugin runs these steps (`build-feature`, `release`).
