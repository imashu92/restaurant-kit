# Go live

Any host that runs Next.js works. The kit is developed on [Vercel](https://vercel.com); a restaurant needs one of its paid plans,
because the free one is for personal use.

## 1. Choose a database

Without one, orders and menu changes disappear when the server restarts. Pick one:

**Firebase:** the order board updates instantly, and staff and customers can get phone notifications.

1. Create a project and add a web app. Turn on Firestore and Anonymous sign-in.
2. Publish `firestore.rules` and `firestore.indexes.json` from the example. **The rules keep customers' phone numbers and
   addresses private:** publish them before you take orders.
3. Set `FIREBASE_SERVICE_ACCOUNT` to the service account JSON. From the web app's settings, set `NEXT_PUBLIC_FIREBASE_API_KEY`,
   `_AUTH_DOMAIN`, `_PROJECT_ID`, `_MESSAGING_SENDER_ID`, `_APP_ID` and `_VAPID_KEY`.

**Upstash Redis:** simpler. Pages check for updates every few seconds. Set `KV_REST_API_URL` and `KV_REST_API_TOKEN`.

## 2. Add the settings

Set these as environment variables at your host, never in the code:

| Setting                                  | Needed?  | What it is                                                                           |
| ---------------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `AUTH_SECRET`                            | Yes      | 16 or more random characters that sign staff logins                                  |
| `OWNER_PASSCODE`, `ADMIN_PASSCODE`       | Yes      | 6 or more characters each. Without them nobody can sign in                           |
| The database settings above              | Yes      |                                                                                      |
| `NEXT_PUBLIC_SITE_URL`                   | Yes      | `https://your-site.example`                                                          |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional | New orders in a Telegram chat                                                        |
| `ORDER_WEBHOOK_URL`                      | Optional | Sends each new order, including the customer's phone and address, to your own system |

## 3. Try it before customers do

On a real phone, on the live site:

- [ ] Order as a customer. Check the prices, the tax and the total against your own menu.
- [ ] Follow that order on the staff board until it is done, and watch the customer's page change.
- [ ] Pause orders, and check that a customer can't order.
- [ ] Mark a dish sold out, and look at the menu.
- [ ] Add a dish with a photo at `/owner/menu`, find it on the menu, and remove it again.
- [ ] Print the QR codes from `/admin/qr` and scan one. Checkout should know the table.
- [ ] Turn on sound alerts on the kitchen's phone or tablet, and place one more order.

## Before you open

- You are responsible for your own tax, food labelling and privacy rules.
- The built-in limit on orders works per server. Put a firewall in front of a busy site.
- Customers pay on delivery or at the counter: there is no online payment yet.
