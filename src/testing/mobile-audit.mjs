/**
 * Phone rules, checked in a real page: `expect(await page.evaluate(mobileAudit)).toEqual([])` in Playwright.
 * Plain JavaScript because test runners don't compile TypeScript inside node_modules, and self-contained because
 * Playwright sends the function's text to the browser.
 */
export function mobileAudit() {
  const MIN = 44;
  const problems = new Set();
  const name = (el) =>
    `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || "").trim().slice(0, 40)}"`;

  const extra = document.documentElement.scrollWidth - window.innerWidth;
  if (extra > 0) problems.add(`page is ${extra}px wider than the screen`);

  for (const el of document.querySelectorAll("body *")) {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (box.width < 2 || box.height < 2 || style.visibility === "hidden")
      continue;

    const ownText = [...el.childNodes].some(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
    );
    // A link inside a sentence can't be 44px tall; everything else you tap can.
    const inSentence =
      style.display === "inline" &&
      [...(el.parentElement?.childNodes ?? [])].some(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
      );
    if (
      el.matches("a[href], button, select, summary, [role=switch]") &&
      !inSentence &&
      (Math.round(box.width) < MIN || Math.round(box.height) < MIN)
    )
      problems.add(
        `${name(el)} is ${Math.round(box.width)}x${Math.round(box.height)}px, smaller than ${MIN}px`,
      );

    if (
      el.matches(
        "input:not([type=radio], [type=checkbox]), textarea, select",
      ) &&
      parseFloat(style.fontSize) < 16
    )
      problems.add(`${name(el)} text is under 16px, so iPhones zoom in`);

    if (
      ownText &&
      style.overflow === "hidden" &&
      (el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1)
    )
      problems.add(`${name(el)} is cut off`);
  }
  return [...problems];
}
