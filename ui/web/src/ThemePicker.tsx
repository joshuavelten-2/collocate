import { THEMES } from "@collocate/shared";
import { useState } from "react";

import {
  applyTheme,
  isThemeChoice,
  savedTheme,
  type ThemeChoice,
} from "./theme";
import styles from "./ThemePicker.module.css";

/** Picks the page's theme; the choice is remembered on this device. */
export function ThemePicker() {
  const [choice, setChoice] = useState<ThemeChoice>(savedTheme);

  return (
    <label className={styles.picker}>
      Theme
      <select
        value={choice}
        onChange={(event) => {
          const next = event.target.value;
          if (isThemeChoice(next)) {
            applyTheme(next);
            setChoice(next);
          }
        }}
      >
        <option value="system">System</option>
        {THEMES.map((theme) => (
          <option key={theme.id} value={theme.id}>
            {theme.label}
          </option>
        ))}
      </select>
    </label>
  );
}
