"use client";

import { useLayoutEffect, useRef } from "react";
import { FaXmark } from "react-icons/fa6";

/**
 * People double-tap. The second tap would hit whatever was under the button that closed the sheet, such as a link, so a click in
 * the same place within half a second does nothing.
 */
function ignoreSecondTap({ x, y }: { x: number; y: number }) {
  const stop = (e: MouseEvent) => {
    // Clicks from the keyboard have no place and no count.
    if (!e.detail || Math.hypot(e.clientX - x, e.clientY - y) > 30) return;
    e.preventDefault();
    e.stopPropagation();
  };
  addEventListener("click", stop, true);
  setTimeout(() => removeEventListener("click", stop, true), 500);
}

/**
 * A panel over the page: from the bottom on phones, from the side on larger screens. Closes with the button, Escape or a tap
 * outside. Put `SheetBody` in it for the part that scrolls, and `SheetFooter` for buttons that must stay in reach.
 */
export function Sheet({
  open,
  onClose,
  label,
  title,
  closeLabel = "Close",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** What it is, for screen readers. */
  label: string;
  title: React.ReactNode;
  /** The X button, for screen readers. */
  closeLabel?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lastTap = useRef<{ x: number; y: number; at: number }>(null);

  // The native dialog traps focus, closes on Escape and hands focus back; CSS animates it both ways.
  // A layout effect, because it can only hand focus back while it is still on the page.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = "";
      const tap = lastTap.current;
      if (tap && Date.now() - tap.at < 500) ignoreSecondTap(tap);
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className="sheet bg-canvas text-ink shadow-2xl"
      onClickCapture={(e) => {
        if (e.detail)
          lastTap.current = { x: e.clientX, y: e.clientY, at: Date.now() };
      }}
      onCancel={(e) => {
        // A file field inside sends its own "cancel" up here when no file is picked.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      // The inner panel fills the dialog, so a click on the dialog itself is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex max-h-[88dvh] flex-col overflow-y-auto sm:h-full sm:max-h-none">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="min-w-0 font-display text-2xl leading-tight wrap-anywhere">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost -mr-2 size-11 shrink-0 !px-0"
            aria-label={closeLabel}
          >
            <FaXmark aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Scrolls when there is more than fits. Keeps a minimum height, so a phone held sideways scrolls the whole sheet instead. */
export const SheetBody = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`min-h-28 flex-1 overflow-y-auto overscroll-contain px-5 ${className}`}
  >
    {children}
  </div>
);

export const SheetFooter = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`shrink-0 border-t border-line bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 ${className}`}
  >
    {children}
  </div>
);
