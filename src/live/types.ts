/** idle: nothing to watch yet · connecting · live: listeners attached · error: fall back to polling */
export type LiveStatus = "off" | "idle" | "connecting" | "live" | "error";
