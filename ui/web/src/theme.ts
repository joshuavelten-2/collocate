import { THEMES, type ThemeId } from "@collocate/shared";

const STORAGE_KEY = "collocate.theme";

/** A theme, or "system" to follow the operating system's light or dark setting. */
export type ThemeChoice = ThemeId | "system";

/** @returns The learner's saved choice, or "system" if none. */
export function savedTheme(): ThemeChoice {
  const saved = localStorage.getItem(STORAGE_KEY);
  return isThemeId(saved) ? saved : "system";
}

/** @returns Whether a value names a theme. */
export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

/** @returns Whether a value is a theme or "system". */
export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === "system" || isThemeId(value);
}

/**
 * Applies a choice to the page and saves it. The generated theme CSS reads the
 * data-theme attribute; without one it follows the system setting.
 *
 * @param choice The theme, or "system".
 */
export function applyTheme(choice: ThemeChoice) {
  if (choice === "system") {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem(STORAGE_KEY);
  } else {
    document.documentElement.dataset.theme = choice;
    localStorage.setItem(STORAGE_KEY, choice);
  }
}
