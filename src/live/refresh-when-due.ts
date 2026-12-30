"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { OrderingStatus } from "../lib/opening";

/** Asks the server again when orders are due to open or stop, so a page left open doesn't show the wrong thing. */
export function useRefreshWhenDue(ordering: OrderingStatus | null) {
  const router = useRouter();
  useEffect(() => {
    if (!ordering) return;
    // Counted from when the server answered, so a phone with the wrong time still gets it right.
    const timer = setTimeout(
      () => router.refresh(),
      Math.max(ordering.changesInMs, 5000) + 1000,
    );
    return () => clearTimeout(timer);
  }, [ordering, router]);
}
