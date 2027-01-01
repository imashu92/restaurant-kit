import { existsSync, globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

const { exports: PATHS } = JSON.parse(readFileSync("package.json", "utf8")) as {
  exports: Record<string, string | { default: string }>;
};

/** The file behind "restaurant-kit/…", found the way npm does: through "exports" in package.json. */
function fileFor(path: string): string | undefined {
  for (const [key, target] of Object.entries(PATHS)) {
    const [start, end] = key.slice(2).split("*");
    const file = typeof target === "string" ? target : target.default;
    if (end === undefined ? path === start : path.startsWith(start))
      return file.replace("*", path.slice(start.length));
  }
}

const docs = [
  "README.md",
  ...globSync("docs/guides/*.md"),
  ...globSync("stories/**/*.{tsx,mdx}"),
];
const examples = docs.flatMap((doc) => {
  // Comments in stories start each line with " * ".
  const text = readFileSync(doc, "utf8").replace(/^ \* ?/gm, "");
  return [
    ...text.matchAll(/\{([^{}]+)\}\s+from\s+"restaurant-kit\/([^"]+)"/g),
  ].map(([, names, path]) => ({ doc, names, path }));
});

test("the docs have examples", () =>
  expect(examples.length).toBeGreaterThan(15));

test.each(examples)("$doc: restaurant-kit/$path", ({ names, path }) => {
  const file = fileFor(path);
  expect(file && existsSync(file), `no file for ${path}`).toBeTruthy();
  const source = readFileSync(file!, "utf8");
  for (const name of names.split(",").map((n) => n.trim()))
    if (name && name !== "default")
      expect(source).toMatch(
        new RegExp(
          `export (async )?(function|const|type|interface) ${name}\\b`,
        ),
      );
    else if (name) expect(source).toContain("export default");
});
