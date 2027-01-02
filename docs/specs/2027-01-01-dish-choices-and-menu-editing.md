# Dish choices and menu editing (0.5.0)

Status: approved 2027-01-01. Anyone with the owner passcode may add and remove dishes; removed dishes can be brought back.

## What was asked for

Dish choices (size, spice level, extras), and full menu editing in the browser: add and remove dishes, categories and photos.
It must suit bigger restaurants and stay simple for small ones.

## How it works today

- A dish has one price and no choices. The cart remembers "dish → quantity", so one dish can't be in it twice in different ways.
- Staff change a dish's name, description, price and sold-out. Everything else is in `menu.ts`.
- Categories are read from `menu.ts` directly by the menu and the staff editor.
- The server works out every price again from its own menu. That stays.

## Decisions

**Two kinds of choice**

1. **Sizes** belong to one dish. Each size has its own full price and its own sold-out switch. The customer picks exactly one.
2. **Choice lists** are made once and used on many dishes ("Spice level", "Extras"). Each list says how many may be picked
   (at least, at most). Each option has a name, an extra price (0 or more), a veg or non-veg mark, and a sold-out switch.

Lists are shared so that "mushrooms sold out" is one tap, not one per dish.

**Packs stay as they are.** A bucket size that counts towards a bulk order remains its own dish (`pack`), so bulk rules, the
bucket cards and old orders don't change. The editor can add them when bulk ordering is on.

**Where the menu lives.** `menu.ts` stays the starting menu. Changes staff make are saved on top, as now. A site that has never
been edited looks exactly as before, and "Restore original" keeps working for dishes that come from `menu.ts`.

**Removing is hiding.** A removed dish goes to a "Removed" list and can be brought back. Old orders keep their own copy of
names and prices, so they never change.

**Photos** are made smaller in the browser (longest side 1200px, under 300 KB) and kept in the site's own database, served from an
address that changes with each new photo so browsers can keep it. No extra account is needed. Re-saving also removes the
location phones store in photos.

**If the database can't be reached,** customers see the last menu that loaded, or the one in `menu.ts` if there is none. Orders
still need the real menu, as now.

### Approaches considered

| Question     | Picked                                       | Not picked, and why                                                                                                     |
| ------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Choices      | Sizes on the dish, shared lists for the rest | Everything per dish: 20 pizzas means 20 copies of "Extras". Everything shared: sizes rarely cost the same across dishes |
| Menu storage | Changes saved on top of `menu.ts`            | Move the whole menu to the database: needs a migration on every site, and a new site would start empty                  |
| Photos       | The site's own database, made small          | Firebase Storage or Vercel Blob: another service to set up, and Blob ties the kit to one host                           |

## Acceptance criteria

**Customer**

1. A dish with sizes shows "from" its lowest available price. "Add" opens a sheet from the bottom with sizes and lists, the
   total, and an add button. A dish without choices adds in one tap, as today.
2. The add button says what is missing ("Choose a size") until every required choice is made. Sold-out options are visible and
   can't be picked. An option that costs extra shows "+" and the amount.
3. The same dish with different choices is two lines in the cart. Identical choices add up on one line. Each line shows its choices.
4. Carts already saved on customers' phones survive the update.
5. If a dish or an option in the cart is removed or sold out, the cart says which line, and checkout waits until it is taken out.
6. A vegetarian dish with a non-veg extra is marked non-veg in the cart, the order and the kitchen. "Veg" hides non-veg extras.
7. The sheet works by keyboard and screen reader, and at 320px with 44px targets.

**Server**

8. Prices come from the server's own menu: size price, or dish price, plus extras. Names and prices of choices are copied
   into the order.
9. Refused with a clear message: unknown or sold-out size or option, a missing required choice, too many picks, an option from
   a list the dish doesn't use.
10. The limit per dish counts all its lines together, so choices can't get around it.
11. Choices appear on the order board, order tracker, Telegram message, WhatsApp text and webhook. Orders placed before the
    update still show correctly.

**Staff**

12. Add, edit, copy, move and remove a dish: name, description, category, price or sizes, veg mark, spice, "serves", label,
    drawing, photo, choice lists; pack details when bulk ordering is on.
13. Add, rename, reorder and remove categories. One with dishes in it can't be removed until they are moved.
14. Add, edit and remove choice lists. Before saving or removing, it says how many dishes use the list.
15. Mark a dish, size or option sold out in one tap from the menu page.
16. A removed dish disappears for customers at once and can be brought back.
17. Photo from the phone's camera or gallery, with a preview. Only real JPEG, PNG or WebP files are accepted, checked on the
    server by content.
18. Every menu action needs a staff sign-in, checked in the route handler itself.
19. Customers see changes on their next page load, without a new release.

**Sites and quality**

20. A site updated without touching its own files shows the same menu as before.
21. Works the same with memory, Upstash and Firestore. One extra database read at most per page view.
22. Unit tests for prices, rules and cart migration; store tests on all three; browser tests for ordering with choices and for
    adding a dish with a photo; Storybook pages and a guide.

## Not included

Meal deals with their own price (a "Choose a drink" list covers the simple case), extras priced by size, a free-text note per
dish (the order note stays), dishes shown only at certain times, stock counts, translations, import from a spreadsheet, separate
staff logins and a record of who changed what.

## Risks

- Everyone with the owner passcode can change the whole menu. Removing is reversible; separate logins are the real answer.
- Two people editing the same dish at once: the last save wins, as today.
- The cart's saved format changes. Rolling back a site after release empties carts on phones, not orders.

## Build order

1. Kit: types, prices and rules, storage, with tests. 2. Cart and the customer's sheet. 3. Order displays and messages.
2. Staff editor and photos. 5. Storybook, guide, example. 6. Update each site and run its own tests.
