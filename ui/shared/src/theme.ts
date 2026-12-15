// Generated from /design by ui/shared/scripts/build-theme.mjs. Don't edit: run `make theme`.

/** The themes in /design/themes.json, in order. */
export const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
] as const;

/** A theme's id, the value of the data-theme attribute. */
export type ThemeId = (typeof THEMES)[number]["id"];

/** The theme used when nothing else is chosen. */
export const DEFAULT_THEME: ThemeId = "light";
