# Your restaurant's site

A complete ordering site built on [restaurant-kit](https://github.com/imashu92/restaurant-kit). Copy this folder to start yours.

```bash
npm install
npm run dev     # http://localhost:3000
```

Staff sign in at `/login`. On your own computer the passcodes are `owner123` and `admin123`; a live site has none until
you set them.

1. `src/brand/config.ts`: name, contact details, country, tax and ways to order.
2. `src/brand/menu.ts`: your dishes and prices.
3. `src/app/globals.css`: pick a theme or write your own.
4. `src/app/(shop)/page.tsx`: your home page.
5. `public/sw.js`: the name shown on notifications.

Everything else is one-line files pointing at the kit. Settings for a live site are in the kit's README.
