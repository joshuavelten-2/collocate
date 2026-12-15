// Generates src/theme.css and src/theme.ts from the design decisions in /design.
// Run with `make theme` (or `pnpm --filter @collocate/shared gen:theme`).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const designDir = join(here, "../../../design");
const read = (name) => JSON.parse(readFileSync(join(designDir, name), "utf8"));

const themes = read("themes.json");
const typography = read("typography.json");
const layout = read("layout.json");

const HEADER =
  "/* Generated from /design by ui/shared/scripts/build-theme.mjs. Don't edit: run `make theme`. */";

function themeVars(theme) {
  return [
    `color-scheme: ${theme["color-scheme"]};`,
    ...Object.entries(theme.colors).map(
      ([role, value]) => `--color-${role}: ${value};`,
    ),
    ...Object.entries(theme.shadows).map(
      ([name, value]) => `--shadow-${name}: ${value};`,
    ),
  ];
}

function sharedVars() {
  const vars = [];
  for (const [name, value] of Object.entries(typography.families))
    vars.push(`--font-${name}: ${value};`);
  for (const [name, style] of Object.entries(typography.styles)) {
    vars.push(`--text-${name}-size: ${style.size};`);
    vars.push(`--text-${name}-line-height: ${style["line-height"]};`);
    vars.push(`--text-${name}-weight: ${style.weight};`);
    if (style["letter-spacing"])
      vars.push(`--text-${name}-letter-spacing: ${style["letter-spacing"]};`);
    if (style.transform)
      vars.push(`--text-${name}-transform: ${style.transform};`);
  }
  for (const [group, values] of Object.entries(layout)) {
    for (const [name, value] of Object.entries(values))
      vars.push(`--${group}-${name}: ${value};`);
  }
  return vars;
}

function block(selector, lines) {
  return `${selector} {\n${lines.map((l) => `  ${l}`).join("\n")}\n}`;
}

const names = Object.keys(themes.themes);
const fallback = themes.default;
const css = [
  HEADER,
  "",
  block(":root,\n:host", [
    ...sharedVars(),
    ...themeVars(themes.themes[fallback]),
  ]),
];
for (const name of names) {
  css.push(
    "",
    block(
      `[data-theme="${name}"],\n:host([data-theme="${name}"])`,
      themeVars(themes.themes[name]),
    ),
  );
}
// With no choice made, follow the system setting.
for (const name of names) {
  const scheme = themes.themes[name]["color-scheme"];
  if (name === fallback || scheme === themes.themes[fallback]["color-scheme"])
    continue;
  css.push(
    "",
    `@media (prefers-color-scheme: ${scheme}) {\n${block(
      ":root:not([data-theme]),\n:host(:not([data-theme]))",
      themeVars(themes.themes[name]),
    )
      .split("\n")
      .map((l) => `  ${l}`)
      .join("\n")}\n}`,
  );
}
writeFileSync(join(here, "../src/theme.css"), `${css.join("\n")}\n`);

const list = names.map(
  (id) =>
    `  { id: ${JSON.stringify(id)}, label: ${JSON.stringify(themes.themes[id].label)} },`,
);
writeFileSync(
  join(here, "../src/theme.ts"),
  `${HEADER.replace("/*", "//").replace(" */", "")}

/** The themes in /design/themes.json, in order. */
export const THEMES = [
${list.join("\n")}
] as const;

/** A theme's id, the value of the data-theme attribute. */
export type ThemeId = (typeof THEMES)[number]["id"];

/** The theme used when nothing else is chosen. */
export const DEFAULT_THEME: ThemeId = ${JSON.stringify(fallback)};
`,
);
console.log(`theme.css and theme.ts written: ${names.join(", ")}`);
