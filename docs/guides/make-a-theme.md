# Make a theme

A theme is ten colours and a heading font. The kit comes with two, `chilli` and `forest`. In this Storybook, the paintbrush in the
toolbar switches between them.

## Use one of them

In `src/app/globals.css`:

```css
@import "tailwindcss";
@import "restaurant-kit/styles.css";
@import "restaurant-kit/themes/forest.css";
```

## Write your own

Put this in place of the theme import, and change the values:

```css
:root {
  --font-display: Georgia, serif; /* headings */
  --color-canvas: #f7f8fb; /* page background */
  --color-canvas-dark: #e9ecf4; /* quiet panels */
  --color-ink: #171b2b; /* text */
  --color-muted: #5a6075; /* secondary text */
  --color-line: #d9deea; /* borders */
  --color-primary: #2743b8; /* buttons and links: your brand */
  --color-primary-dark: #1c328c; /* the same, pressed */
  --color-accent: #ffb84d; /* highlights */
  --color-accent-ink: #6b4300; /* text on a light accent */
  --color-success: #2a6c2d; /* ready, paid, available */
}
```

Set `--font-body` as well to change the text font.

## Keep it readable

Kitchens are bright and phones are dim. Two pairs matter most:

- white text on `primary`: every main button
- `muted` text on `canvas`: descriptions and hints

Both need a contrast of at least 4.5 to 1. Check them with a
[contrast checker](https://webaim.org/resources/contrastchecker/).

## Use the colours in your own pages

They are ordinary Tailwind classes: `bg-primary`, `text-muted`, `border-line`. For buttons, use `btn-primary`, `btn-outline` or
`btn-ghost`; for a text box `field`, for a white panel `card`. Icons come from
[react-icons](https://react-icons.github.io/react-icons/).
