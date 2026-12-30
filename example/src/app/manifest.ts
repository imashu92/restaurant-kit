import type { MetadataRoute } from "next";
import { RESTAURANT } from "@/brand/config";

/** Lets Android install the site as an app. Phones need PNG icons of 192 and 512 pixels: add yours to public/. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: RESTAURANT.name,
    short_name: RESTAURANT.name,
    description: RESTAURANT.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#b3261e",
    theme_color: "#b3261e",
    icons: [],
  };
}
