# restaurant-kit

The shared look, components and ordering features behind our food brands. Each brand has its own small app that
adds its name, menu, colours and home page:

| App                      | Business                                 |
| ------------------------ | ---------------------------------------- |
| `imashu92/my-restaurant` | Handi House: dine-in and takeaway        |
| `imashu92/biryani-app`   | Biryani by the bucket: delivery and bulk |

## What's inside

| Folder                            | What it holds                                                            |
| --------------------------------- | ------------------------------------------------------------------------ |
| `src/styles.css`                  | Design tokens, buttons, cards, fields, motion                            |
| `src/themes/`                     | One file of colours and fonts per brand                                  |
| `src/ui/`                         | Small pieces: veg mark, spice level, dish picture, handi, install button |
| `src/shop/`                       | Cart, menu, checkout, order tracker, header, footer                      |
| `src/staff/`                      | Order board, menu editor, sign-in                                        |
| `src/live/`, `src/notifications/` | Live updates, push, notification centre                                  |
| `src/lib/`                        | Order rules, money, scheduling and bulk, sign-in, storage                |
| `src/api/`, `src/pages/`          | Ready-made routes and pages an app re-exports in one line                |
| `preview/`                        | Every component in every theme, side by side: `npm run preview`          |

## How an app uses it

The kit reads the brand from two files the app provides, mapped to `@brand/config` and `@brand/menu` in the app's
`tsconfig.json`, `next.config.ts` (`turbopack.resolveAlias`) and `vitest.config.ts`. Copy the setup from
`biryani-app`; `preview/brand/` shows everything the two files must export, and TypeScript reports what is missing.
`BRAND` in `@brand/config` switches features on: ways to order, bulk rules, quantity limits.

## Releasing a change

1. Make the change, look at `npm run preview`, and run `npm run check && npm run lint && npm run typecheck && npm test`.
2. Raise `version` in `package.json`.
3. For each app that should get it: `npm run install-into -- ../biryani-app`, then run that app's checks and commit.

Each app keeps its own packed copy in `vendor/`. That is why Vercel needs no access to this repository, and why a
change here can't affect a live site until step 3.

## Starting another brand

1. Copy `biryani-app`, then replace `src/brand/`, the home page and `public/`.
2. Add `src/themes/<brand>.css` here and add it to `preview/app/`.
3. Give it its own Firebase project, passcodes and Vercel project, so orders and customers stay separate.
