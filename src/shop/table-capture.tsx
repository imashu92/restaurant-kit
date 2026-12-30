"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useCart } from "./cart-context";

/** Reads ?table=5 from the QR code link and remembers it for checkout. */
export function TableCapture() {
  const params = useSearchParams();
  const { setTable, ready } = useCart();
  const raw = params.get("table");
  useEffect(() => {
    if (ready && raw && /^[A-Za-z0-9]{1,4}$/.test(raw))
      setTable(raw.toUpperCase());
  }, [raw, ready, setTable]);
  return null;
}
