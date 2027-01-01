# Contributing

Bug reports, fixes and new regions or themes are welcome.

```bash
npm install
npm run storybook
npm run check && npm run lint && npm run typecheck && npm test   # also checks the imports in every code example
npm run storybook:build && npm run test:stories   # opens every story in every theme, with accessibility checks
npm run example -- typecheck build                # installs the kit like a new user would
```

Branch from `develop` and open pull requests into `develop`; `main` holds released versions.

The first run of `test:stories` needs `npx playwright install chromium`.

- **It must suit more than one restaurant.** Names, prices and rules for one business belong in that site, not here. If
  behaviour differs between restaurants, add a setting to `src/lib/brand.ts`; if between countries, to `src/lib/region.ts`.
- **A new component needs its own page** in `stories/`: what it is for, code to copy, and a comment on each option.
- **A new theme** goes in `src/themes/`, `.storybook/preview.css`, the list in `.storybook/preview.tsx` and the one in
  `test/stories.spec.ts`.
- **Design for phones first:** easy to tap, readable, usable with a keyboard and a screen reader.
- **Raise `version`** in `package.json` with every change to `src/`.

Found a security problem? Please don't open a public issue: use "Report a vulnerability" on the repository's Security tab.

## Keeping a fixed copy in a site

`npm run install-into -- ../my-site` packs this version into the site's `vendor/` folder and installs it from there. The site
then builds without reaching this repository, and only changes when you run it again.
