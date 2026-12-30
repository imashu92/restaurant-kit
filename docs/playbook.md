# Playbook

The project's memory: what was asked, what was decided, and what the next task should know. Newest first, a few lines each.
Never write secret values here.

## 2026-12-30 — Opening hours, pause, and staff order (0.4.0)

- From a review of both sites: orders were accepted at 3 AM, the 11th order from one Wi-Fi was refused, newest orders came first.
- Owner's decisions: while closed, show the menu but block orders (bookings stay possible); name and phone optional at tables.
- Added without asking: staff can keep taking orders for an hour, because the cut-off would also stop guests still seated.
- The pause ends by itself, so nobody can forget to switch orders back on.
- Site tests must not depend on the time of day: sign in as staff and `PATCH /api/owner/ordering` with `extend` first.
- Next from the review: open the menu straight after a table scan, a visible "Place order", smaller fonts, one menu read per page.

## 2026-12-30 — Working method, and what came before

- Work now goes through `develop` with one approved plan per change; see "How work gets done" in `AGENTS.md`. Before, changes
  went straight to `main`.
- A merge into `develop` opens the release pull request by itself (`release-pr.yml`, copied from `SI-Software-kit`).
- The owner wants to make this repository public later, so nothing here names one restaurant. Before that: decide on the
  git history (early commits name a real business and its phone number), the licence (MIT now) and an npm name
  (`restaurant-kit` is taken).
- No MUI: the components are already themeable, and it would add a second styling system. Icons: `react-icons`.
- Sites install a packed copy, and npm trusts it by name and hash. Never repack a released version: raise it.
- The Firestore rules tests still live in the Handi House repository.
