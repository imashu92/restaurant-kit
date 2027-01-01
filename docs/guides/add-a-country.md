# Add a country

Currency, tax, clock and phone numbers all come from one setting, `BRAND.region`. India, the USA and the UK are ready to use:

```ts
import { UK } from "restaurant-kit/lib/region";

region: UK,
```

## Close to one of them? Change what differs

```ts
import { USA } from "restaurant-kit/lib/region";

region: { ...USA, timeZone: "America/Chicago" },
```

Canada has the same phone numbers as the USA:

```ts
region: {
  ...USA,
  locale: "en-CA",
  currency: "CAD",
  timeZone: "America/Toronto",
  tax: { name: "HST", included: false },
},
```

## Write a new one

```ts
import type { Region } from "restaurant-kit/lib/region";

const UAE: Region = {
  locale: "en-AE",
  currency: "AED",
  priceDecimals: 2,
  timeZone: "Asia/Dubai",
  tax: { name: "VAT", included: true },
  phone: {
    countryCode: "971",
    trunkPrefix: "0",
    pattern: /^5\d{8}$/,
    hint: "05…",
    error: "Enter a valid UAE mobile number",
  },
  payInPerson: "Cash or card",
};
```

| Setting             | What to put                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `locale`            | How dates and numbers are written. The kit's own words stay English                                 |
| `currency`          | The three-letter code                                                                               |
| `priceDecimals`     | `0`: a price of 320 means 320. `2`: 1450 means 14.50. Don't change it once you have orders          |
| `timeZone`          | The restaurant's, such as `Asia/Dubai`. Opening hours and bookings use it, wherever the customer is |
| `tax.included`      | `true` if your menu prices already contain the tax                                                  |
| `phone.pattern`     | A valid mobile number without the country code and without `trunkPrefix`                            |
| `phone.trunkPrefix` | What people dial first inside the country, if anything. Customers may type it or leave it out       |
| `payInPerson`       | How people pay at the counter or the door                                                           |

The tax **rate** is `TAX_RATE` in your config. Ask an accountant which rate and wording apply to you.

Made one that works? [Send it in](https://github.com/imashu92/restaurant-kit/blob/main/CONTRIBUTING.md), so the next restaurant
doesn't have to.
