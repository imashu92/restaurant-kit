import Image from "next/image";
import {
  FaBowlFood,
  FaBurger,
  FaIceCream,
  FaLeaf,
  FaMugSaucer,
  FaPizzaSlice,
  FaBowlRice,
  FaBreadSlice,
  FaCheese,
  FaDrumstickBite,
  FaEgg,
  FaFire,
  FaFish,
} from "react-icons/fa6";
import type { MenuItem } from "../lib/menu-types";

const ART: Record<
  MenuItem["art"],
  { icon: React.ComponentType<{ size?: number }>; from: string; to: string }
> = {
  biryani: { icon: FaBowlRice, from: "#f4c14d", to: "#d9822b" },
  chicken: { icon: FaDrumstickBite, from: "#e0794a", to: "#a63a1f" },
  mutton: { icon: FaBowlFood, from: "#b8453a", to: "#6e1f1b" },
  egg: { icon: FaEgg, from: "#f7d46b", to: "#e0a02b" },
  fish: { icon: FaFish, from: "#5fa8a0", to: "#2c6670" },
  bread: { icon: FaBreadSlice, from: "#ecc98a", to: "#b9844a" },
  paneer: { icon: FaCheese, from: "#f2a65a", to: "#d4682b" },
  dal: { icon: FaBowlFood, from: "#e8b53a", to: "#b57a14" },
  tikka: { icon: FaFire, from: "#e8683a", to: "#8f2418" },
  pizza: { icon: FaPizzaSlice, from: "#f2b35a", to: "#c4482a" },
  burger: { icon: FaBurger, from: "#e5a54b", to: "#8a4b1f" },
  noodles: { icon: FaBowlFood, from: "#f0c36a", to: "#b8642a" },
  salad: { icon: FaLeaf, from: "#9ccb6b", to: "#3f7d3a" },
  dessert: { icon: FaIceCream, from: "#f0a8b8", to: "#a8506e" },
  drink: { icon: FaMugSaucer, from: "#b98a68", to: "#5a3a2a" },
};

/**
 * Photo when available, otherwise a themed illustration so the menu never shows broken images.
 */
export function DishImage({
  item,
  sizes,
  priority,
}: {
  /** Uses its `image`, or draws its `art`. */
  item: Pick<MenuItem, "name" | "image" | "art">;
  /** How wide it is shown, so phones load a small photo: `96px`. */
  sizes: string;
  /** Loads the photo first. For the one big photo at the top of a page. */
  priority?: boolean;
}) {
  if (item.image) {
    return (
      <Image
        src={item.image}
        alt={item.name}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
    );
  }
  const { icon: Icon, from, to } = ART[item.art];
  return (
    <div
      aria-hidden
      className="flex size-full items-center justify-center text-white/90"
      style={{
        background: `radial-gradient(circle at 30% 25%, ${from}, ${to})`,
      }}
    >
      <Icon size={40} />
    </div>
  );
}
