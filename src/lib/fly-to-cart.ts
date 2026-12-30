/**
 * Sends a copy of a dish picture arcing into the cart button (`[data-cart-target]`), so the customer sees
 * where the dish went. Purely decorative: does nothing if motion is reduced or the target isn't there.
 */
export function flyToCart(source: HTMLElement | null) {
  const target = document.querySelector("[data-cart-target]");
  if (
    !source ||
    !target ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  const ghost = source.cloneNode(true) as HTMLElement;
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: "0",
    zIndex: "60",
    pointerEvents: "none",
  });
  document.body.append(ghost);
  const flight = ghost.animate(
    [
      { transform: "none", borderRadius: "1rem" },
      {
        transform: `translate(${dx * 0.35}px, ${dy * 0.7 - 30}px) scale(0.55)`,
        borderRadius: "50%",
        offset: 0.55,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(0.08)`,
        borderRadius: "50%",
      },
    ],
    { duration: 620, easing: "cubic-bezier(0.45, 0, 0.3, 1)" },
  );
  const remove = () => ghost.remove();
  flight.onfinish = remove;
  flight.oncancel = remove;
}
