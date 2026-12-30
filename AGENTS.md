# AGENTS.md

Shared code for several live ordering sites. See README.md for the layout and release steps.

- **Belongs here:** anything two brands would use the same way. **Doesn't:** a brand's name, menu, prices, photos or
  home page. Something only one brand needs starts in that brand's app and moves here when a second one wants it.
- Never write a brand's name, colour or rule into `src/`. Read `BRAND`/`RESTAURANT` from `@brand/config`, use the colour
  tokens, and add a `BrandSettings` option (`src/lib/brand.ts`) for behaviour that differs.
- `@brand/*` is bundled into the browser: no secrets.
- Inside `src/`, import by relative path. The app supplies `next`, `react`, `firebase` and so on (peer dependencies).
- Next.js reads `export const dynamic` and the proxy's `config` only from the app's own file, so pages here don't
  set them: the app's one-line route file must.
- Prices, totals, dates and bulk rules are decided on the server (`src/api/orders.ts`). The browser's checks are a courtesy.
- Phone, address and push tokens are private: only `orderPrivate/*` in Firestore, never in `toPublicOrder`/`toPublicDoc`.
- Orders booked ahead must stay on the staff board until their day: `lib/store/board.ts` and `live/staff-live.tsx`.
- Changing `firestore.rules`? Copy it to each app and republish it in each Firebase project. The emulator tests that cover the
  rules and the Firestore store live in `my-restaurant` (`npm run test:emulator`).
- Always raise `version` with a change; apps identify a kit by its file name.
