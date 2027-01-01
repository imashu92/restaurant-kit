import { FaPepperHot } from "react-icons/fa6";

const LABELS = ["Mild", "Medium", "Hot", "Extra hot"];

/** Chillies next to a dish, with the words for screen readers. */
export function Spice({
  level,
}: {
  /** 0 shows nothing. */
  level: 0 | 1 | 2 | 3;
}) {
  if (level === 0) return null;
  return (
    <span
      className="inline-flex items-center gap-0.5 text-primary"
      title={LABELS[level]}
    >
      {Array.from({ length: level }, (_, i) => (
        <FaPepperHot key={i} size={11} aria-hidden />
      ))}
      <span className="sr-only">{LABELS[level]} spice</span>
    </span>
  );
}
