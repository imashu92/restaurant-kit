import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { Sheet, SheetBody, SheetFooter } from "../../src/ui/sheet";
import { page } from "../helpers";

/**
 * A panel over the page: from the bottom on phones, from the side on larger screens. Closes with the button, Escape or a tap
 * outside, and gives the focus back. The cart, the dish choices and the menu editor use it.
 *
 * ```tsx
 * import { Sheet, SheetBody, SheetFooter } from "restaurant-kit/ui/sheet";
 *
 * <Sheet open={open} onClose={close} label="Allergens" title="Allergens">
 *   <SheetBody>This part scrolls.</SheetBody>
 *   <SheetFooter>This part stays in reach.</SheetFooter>
 * </Sheet>;
 * ```
 */
const meta = {
  title: "UI/Sheet",
  component: Sheet,
  subcomponents: { SheetBody, SheetFooter } as Meta["subcomponents"],
  args: {
    open: true,
    onClose: () => {},
    label: "Allergens",
    title: "Allergens",
    children: null,
  },
  parameters: page(480),
  render: function Demo(args) {
    const [open, setOpen] = useState(args.open);
    const close = () => setOpen(false);
    return (
      <div className="p-4">
        <button
          type="button"
          className="btn-outline"
          onClick={() => setOpen(true)}
        >
          Open
        </button>
        <Sheet {...args} open={open} onClose={close}>
          <SheetBody className="py-5">
            Our kitchen uses nuts, milk, eggs, wheat and sesame.
          </SheetBody>
          <SheetFooter>
            <button
              type="button"
              className="btn-primary w-full"
              onClick={close}
            >
              Got it
            </button>
          </SheetFooter>
        </Sheet>
      </div>
    );
  },
} satisfies Meta<typeof Sheet>;
export default meta;

export const Open: StoryObj<typeof meta> = {};
