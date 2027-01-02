# Playbook

What was decided and why, so the next task doesn't have to find out again. Newest first, a few lines each. Anyone can read this
file: no secrets, business names, contact details or plans.

## 2027-01-02 — Dish pictures in the staff's menu (0.6.0)

- Staff couldn't see which dishes lacked a photo. The list now shows what customers see, the drawing included, next to the words
  "No photo".
- Each pack counts as its own dish, so each pack size without a photo is listed.

## 2027-01-01 — Dish choices and menu editing (0.5.0)

Plan: `docs/specs/2027-01-01-dish-choices-and-menu-editing.md`.

- Sizes belong to one dish and have full prices. Choices are lists used on many dishes. Packs stay separate, because bulk orders
  count them.
- `menu.ts` holds the defaults. Staff changes are stored as differences, so later changes to `menu.ts` still come through.
- Ids are never used again: a removed list leaves a marker, or a new one with the same name would appear on old dishes.
- Photos are in the site's database, one document each, at an address that changes with each photo. That keeps setup to one file.
- A line in the cart that can't be ordered stays visible until the customer takes it out. Dropping it silently changed the total.
- The demo in Storybook runs the real menu rules with the memory store, so it can't drift from the server.
- An independent tester found what our own tests missed: a double tap reached the WhatsApp link under the closing sheet, and staff
  forms lost keyboard focus. `ui/sheet.tsx` now handles both for every sheet.
- Veg or non-veg has to be picked for a new dish, also with `vegMarks: false`: the "Veg" filter uses it.
- Run a new browser test on the old code too. One passed there, because an emulated phone zooms out to fit a page that is too wide:
  compare with the width you set, not with `innerWidth`.
- Firestore's `mergeFields` fails for ids with a dot. Use `update` with a `FieldPath`. Only an emulator test shows this.

## 2027-01-01 — Documentation people can find (0.4.1)

- Storybook is published to GitHub Pages from `main` (`.github/workflows/storybook.yml`). It waits until the repository is public.
- Each component has its own page. Options are described in the code, next to the props, and Storybook lists them.
- Guides are plain files in `docs/guides`. Storybook shows the same files, so there is one copy.
- Stories with bars stuck to the screen run in their own frame (`page()` in `stories/helpers.tsx`), or they cover the docs page.

## 2026-12-30 — Opening hours, pause, and staff order (0.4.0)

- While closed, the menu stays visible and orders are blocked; bookings for later stay possible.
- Staff can keep taking orders for an hour after the last order, because the cut-off would also stop guests still seated.
- A pause ends by itself, so nobody can forget to switch orders back on.
- A site's tests must not depend on the time of day: sign in as staff and `PATCH /api/owner/ordering` with `extend` first.

## 2026-12-30 — Foundations

- No MUI or other UI library: the components are already themeable, and it would add a second styling system. Icons are
  `react-icons`.
- Sites install a packed copy, and npm trusts it by name and hash. Never repack a released version: raise it.
- On npm, `restaurant-kit` belongs to an unrelated package. Publishing there needs another name.
