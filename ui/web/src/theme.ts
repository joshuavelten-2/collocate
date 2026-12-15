import { THEMES, type ThemeId } from "@collocate/shared";

const STORAGE_KEY = "collocate.theme";

/** A theme, or "system" to follow the operating system's light or dark setting. */
export type ThemeChoice = ThemeId | "system";

/** @returns The learner's saved choice, or "system" if none. */
export function savedTheme(): ThemeChoice {
  const saved = localStorage.getItem(STORAGE_KEY);
  return THEMES.some((t) => t.id === saved) ? (saved as ThemeId) : "system";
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
