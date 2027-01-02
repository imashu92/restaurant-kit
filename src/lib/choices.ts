import type { ChoiceList, MenuItem } from "./menu-types";

/** What a customer picked for one dish. The same rules run in the cart and, when it counts, on the server. */
export interface Selection {
  /** A DishSize id. */
  size?: string;
  /** `optionKey`s. */
  options?: string[];
}

/** What was picked, copied into the order so later menu changes don't touch it. */
export interface LineChoices {
  size?: { id: string; name: string };
  choices?: { id: string; list: string; name: string; price: number }[];
}

export const optionKey = (listId: string, optionId: string) =>
  `${listId}/${optionId}`;

/** Ids in the store's sold-out set. A dish uses its own id. */
export const sizeSoldOutKey = (itemId: string, sizeId: string) =>
  `${itemId}#${sizeId}`;
export const optionSoldOutKey = (listId: string, optionId: string) =>
  `+${optionKey(listId, optionId)}`;

/** Needs the choice sheet; other dishes go into the cart with one tap. */
export const hasChoices = (item: MenuItem) =>
  !!item.sizes?.length || !!item.choices?.length;

/** The same dish with the same choices has the same key, whatever order they were picked in. A plain dish uses its id. */
export function lineKey(itemId: string, { size, options }: Selection = {}) {
  if (!size && !options?.length) return itemId;
  return [itemId, size ?? "", ...[...new Set(options)].sort()].join("|");
}

const available = (list: ChoiceList) => list.options.filter((o) => !o.soldOut);

/** The dish itself, or everything it can't be ordered without. */
export const isSoldOut = (item: MenuItem) =>
  !!item.soldOut ||
  (!!item.sizes?.length && item.sizes.every((s) => s.soldOut)) ||
  (item.choices ?? []).some((list) => available(list).length < list.min);

/** The least a customer can pay for the dish, after what they picked so far, and whether what they still have to pick can make it more. */
export function startingPrice(
  item: MenuItem,
  { size, options = [] }: Selection = {},
): {
  price: number;
  from: boolean;
} {
  const range = (prices: number[], take: number) => {
    const sorted = [...prices].sort((a, b) => a - b);
    const sum = (list: number[]) => list.reduce((n, p) => n + p, 0);
    return [sum(sorted.slice(0, take)), sum(sorted.reverse().slice(0, take))];
  };
  const usable = <T extends { soldOut?: boolean }>(all: T[]) => {
    const left = all.filter((x) => !x.soldOut);
    return left.length ? left : all;
  };
  const picked = item.sizes?.find((s) => s.id === size);
  let [low, high] = item.sizes?.length
    ? range(
        (picked ? [picked] : usable(item.sizes)).map((s) => s.price),
        1,
      )
    : [item.price, item.price];
  for (const list of item.choices ?? []) {
    const isPicked = (o: { id: string }) =>
      options.includes(optionKey(list.id, o.id));
    const chosen = list.options.filter(isPicked);
    const [least, most] = range(
      usable(list.options.filter((o) => !isPicked(o))).map((o) => o.price),
      Math.max(0, list.min - chosen.length),
    );
    const extra = chosen.reduce((n, o) => n + o.price, 0);
    low += extra + least;
    high += extra + most;
  }
  return { price: low, from: high > low };
}

/** "Choose one", "Choose 2 to 3", "Optional, up to 2": under the name of a list. */
export function choiceRule({ min, max, options }: ChoiceList): string {
  const most = Math.min(max, options.length);
  if (!min)
    return most >= options.length ? "Optional" : `Optional, up to ${most}`;
  if (min === most) return min === 1 ? "Choose one" : `Choose ${min}`;
  return `Choose ${min} to ${most}`;
}

export interface PricedLine extends LineChoices {
  unitPrice: number;
  /** False as soon as one picked option is non-veg. */
  veg: boolean;
  /** Why it can't be ordered like this, in words for the customer. */
  problem?: {
    message: string;
    /** "size" or a list's id, when something still has to be picked. */
    missing?: string;
  };
}

/** Price, veg mark and names for a dish with these choices, and the first thing wrong with them. */
export function priceLine(item: MenuItem, sel: Selection = {}): PricedLine {
  const problems: NonNullable<PricedLine["problem"]>[] = [];
  const missing: typeof problems = [];
  const gone = (what: string) =>
    problems.push({ message: `${what} is no longer available.` });
  const soldOut = (what: string) =>
    problems.push({ message: `${what} is sold out right now.` });

  let unitPrice = item.price;
  let veg = item.veg;
  let size: LineChoices["size"];
  if (item.sizes?.length) {
    const picked = item.sizes.find((s) => s.id === sel.size);
    if (picked) {
      unitPrice = picked.price;
      size = { id: picked.id, name: picked.name };
      if (picked.soldOut) soldOut(`${item.name}, ${picked.name},`);
    } else if (sel.size) gone(`That size of ${item.name}`);
    else missing.push({ message: "Choose a size", missing: "size" });
  } else if (sel.size) gone(`That size of ${item.name}`);

  const wanted = new Set(sel.options);
  const choices: NonNullable<LineChoices["choices"]> = [];
  for (const list of item.choices ?? []) {
    let count = 0;
    for (const o of list.options) {
      const id = optionKey(list.id, o.id);
      if (!wanted.delete(id)) continue;
      count++;
      unitPrice += o.price;
      veg &&= o.veg;
      choices.push({ id, list: list.name, name: o.name, price: o.price });
      if (o.soldOut) soldOut(o.name);
    }
    if (count > list.max)
      problems.push({
        message: `${list.name}: choose at most ${list.max}.`,
      });
    if (count < list.min)
      missing.push({
        message:
          list.min - count > 1
            ? `${list.name}: choose ${list.min - count} more`
            : `${list.name}: choose one${count ? " more" : ""}`,
        missing: list.id,
      });
  }
  if (wanted.size) gone(`One of your choices for ${item.name}`);

  return {
    unitPrice,
    veg,
    ...(size && { size }),
    ...(choices.length && { choices }),
    problem: problems[0] ?? missing[0],
  };
}

/** "Large · Hot · Mushrooms", or nothing for a dish without choices. */
export const choicesText = ({ size, choices }: LineChoices) =>
  [size?.name, ...(choices ?? []).map((c) => c.name)]
    .filter(Boolean)
    .join(" · ");
