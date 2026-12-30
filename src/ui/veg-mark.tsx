/** Standard Indian veg / non-veg food mark. */
export function VegMark({
  veg,
  className = "",
}: {
  veg: boolean;
  className?: string;
}) {
  const c = veg ? "#2f7d32" : "#a4251d";
  return (
    <span
      role="img"
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      className={`inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-2 ${className}`}
      style={{ borderColor: c }}
    >
      <span className="size-2 rounded-full" style={{ background: c }} />
    </span>
  );
}
