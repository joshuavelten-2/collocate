import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

interface Themes {
  roles: Record<string, string>;
  themes: Record<
    string,
    { colors: Record<string, string>; shadows: Record<string, string> }
  >;
  contrast: { text: string; on: string[]; min: number }[];
}

const themes = JSON.parse(
  readFileSync(
    join(import.meta.dirname, "../../../design/themes.json"),
    "utf8",
  ),
) as Themes;

/** WCAG 2 relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

describe.each(Object.entries(themes.themes))("theme %s", (_, theme) => {
  it("gives every role a colour, and no colour to a role that doesn't exist", () => {
    expect(Object.keys(theme.colors).sort()).toEqual(
      Object.keys(themes.roles).sort(),
    );
  });

  it("has both shadows", () => {
    expect(Object.keys(theme.shadows).sort()).toEqual(["card", "popover"]);
  });

  const pairs = themes.contrast.flatMap(({ text, on, min }) =>
    on.map((background) => ({ text, background, min })),
  );
  it.each(pairs)(
    "$text on $background reaches $min:1",
    ({ text, background, min }) => {
      expect(
        contrast(theme.colors[text]!, theme.colors[background]!),
      ).toBeGreaterThanOrEqual(min);
    },
  );
});
