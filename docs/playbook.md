# Playbook

What was decided and why, so the next task doesn't have to find out again. Newest first, a few lines each. Anyone can read this
file: no secrets, business names, contact details or plans.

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
