export type HandiState = "resting" | "simmering" | "open";

/**
 * The house handi (clay pot), drawn in SVG and animated by the `.handi` rules in globals.css.
 * resting: lid on, no flame · simmering: flame, steam and a rattling lid · open: lid lifted, steam rising.
 */
export function Handi({
  state,
  className = "",
}: {
  state: HandiState;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 10 160 166"
      aria-hidden
      data-state={state}
      className={`handi overflow-visible ${className}`}
    >
      <g
        className="handi-steam text-muted/80"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M60 50c-7-8 7-14 0-23" />
        <path d="M80 46c-7-8 7-14 0-23" />
        <path d="M100 50c-7-8 7-14 0-23" />
      </g>
      <g className="handi-flame">
        <path
          className="fill-saffron"
          d="M80 174c-10 0-15-6-15-13 0-9 9-13 13-26 11 9 17 17 17 26 0 7-5 13-15 13ZM54 172c-7 0-11-4-11-10 0-7 7-10 10-19 8 6 12 12 12 19 0 6-4 10-11 10ZM106 172c-7 0-11-4-11-10 0-7 7-10 10-19 8 6 12 12 12 19 0 6-4 10-11 10Z"
        />
      </g>
      <path
        className="fill-spice"
        d="M38 72h84c10 11 14 21 14 32 0 21-20 34-56 34s-56-13-56-34c0-11 4-21 14-32Z"
      />
      <path
        className="fill-spice-dark"
        d="M26 94h108a37 37 0 0 1 2 9H24a37 37 0 0 1 2-9Z"
      />
      <rect
        className="fill-spice-dark"
        x="32"
        y="66"
        width="96"
        height="10"
        rx="5"
      />
      <g className="handi-lid">
        <path
          className="fill-saffron"
          d="M40 65c4-14 20-21 40-21s36 7 40 21Z"
        />
        <circle className="fill-saffron" cx="80" cy="40" r="6" />
      </g>
    </svg>
  );
}
