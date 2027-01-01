import Link from "next/link";
import { FaClock, FaLocationDot, FaPhone } from "react-icons/fa6";
import { BRAND, RESTAURANT } from "@brand/config";
import { WhatsAppChatLink } from "./whatsapp-order";

/** Contact details, hours and the WhatsApp link, all from `RESTAURANT`. */
export function SiteFooter() {
  return (
    <footer
      id="contact"
      className="mt-12 border-t sm:mt-16 border-line bg-ink text-canvas/80"
    >
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 pb-24 sm:grid-cols-3">
        <div>
          <p className="font-display text-xl text-canvas">{RESTAURANT.name}</p>
          <p className="mt-1 text-sm">{RESTAURANT.tagline}</p>
        </div>
        <ul className="space-y-2 text-sm sm:col-span-2 sm:grid sm:grid-cols-3 sm:gap-4 sm:space-y-0">
          <li className="flex flex-wrap items-center gap-x-2">
            <FaPhone className="shrink-0 text-accent" aria-hidden />
            <a href={`tel:${RESTAURANT.phone}`} className="tap">
              {RESTAURANT.phone}
            </a>
            <WhatsAppChatLink className="tap ml-1" />
          </li>
          <li className="flex gap-2">
            <FaLocationDot className="mt-1 shrink-0 text-accent" aria-hidden />{" "}
            {RESTAURANT.address}
          </li>
          <li className="flex gap-2">
            <FaClock className="mt-1 shrink-0 text-accent" aria-hidden />{" "}
            {RESTAURANT.hours}
          </li>
        </ul>
        <p className="text-xs text-canvas/50 sm:col-span-3">
          © {new Date().getFullYear()} {RESTAURANT.name}. Prices{" "}
          {BRAND.region.tax.included ? "include" : "exclude"}{" "}
          {BRAND.region.tax.name}. Please tell us about allergies when you
          order.
          {BRAND.staffLink && (
            <Link
              href="/login"
              className="mt-2 flex min-h-11 w-fit items-center text-sm text-canvas/80 underline"
            >
              Staff sign in
            </Link>
          )}
        </p>
      </div>
    </footer>
  );
}
