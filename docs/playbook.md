# Playbook

The project's memory: what was asked, what was decided, and what the next task should know. Newest first, a few lines each.
Never write secret values here.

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
