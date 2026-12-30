import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  FaBagShopping,
  FaBell,
  FaClock,
  FaLocationDot,
  FaPhone,
  FaWhatsapp,
} from "react-icons/fa6";

const meta: Meta = {
  title: "Foundations",
  parameters: { controls: { disable: true } },
};
export default meta;
type Story = StoryObj;

const COLORS = [
  ["bg-canvas", "canvas", "Page background"],
  ["bg-canvas-dark", "canvas-dark", "Quiet panels"],
  ["bg-line", "line", "Borders"],
  ["bg-muted", "muted", "Secondary text"],
  ["bg-ink", "ink", "Text"],
  ["bg-primary", "primary", "Buttons, links, the brand"],
  ["bg-primary-dark", "primary-dark", "Pressed and hover"],
  ["bg-accent", "accent", "Highlights"],
  ["bg-accent-ink", "accent-ink", "Text on a light accent"],
  ["bg-success", "success", "Ready, paid, available"],
];

/** A theme sets these ten colours. Use them as Tailwind classes: `bg-primary`, `text-muted`, `border-line`. */
export const Colors: Story = {
  render: () => (
    <ul className="grid gap-4 sm:grid-cols-2">
      {COLORS.map(([swatch, name, use]) => (
        <li key={name} className="flex items-center gap-3">
          <span
            className={`size-14 shrink-0 rounded-xl border border-line ${swatch}`}
          />
          <span>
            <span className="block font-semibold">{name}</span>
            <span className="block text-sm text-muted">{use}</span>
          </span>
        </li>
      ))}
    </ul>
  ),
};

/** `font-display` for headings, the body font for the rest. */
export const Type: Story = {
  render: () => (
    <div className="space-y-3">
      <p className="font-display text-5xl">Tonight&apos;s menu</p>
      <p className="font-display text-2xl">Section heading</p>
      <p>Body text, for descriptions and everything people read.</p>
      <p className="text-sm text-muted">Small text, for hints and details.</p>
    </div>
  ),
};

/** Four classes: `btn-primary`, `btn-outline`, `btn-ghost`, and `btn` to colour yourself. All are easy to tap. */
export const Buttons: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <button className="btn-primary">Place order</button>
      <button className="btn-outline">Edit</button>
      <button className="btn-ghost">Cancel</button>
      <button className="btn bg-accent text-ink">Order now</button>
      <button className="btn-primary" disabled>
        Saving…
      </button>
    </div>
  ),
};

export const FieldsAndCards: Story = {
  render: () => (
    <div className="card space-y-4 p-5">
      <p className="font-display text-xl">A card</p>
      <label className="block">
        <span className="text-sm font-medium">Name</span>
        <input className="field mt-1" placeholder="A field" />
      </label>
    </div>
  ),
};

/** From [react-icons](https://react-icons.github.io/react-icons/icons/fa6/) (Font Awesome 6): use any of them. */
export const Icons: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6 text-2xl text-primary">
      {[FaBagShopping, FaBell, FaClock, FaLocationDot, FaPhone, FaWhatsapp].map(
        (Icon, i) => (
          <Icon key={i} aria-hidden />
        ),
      )}
    </div>
  ),
};
