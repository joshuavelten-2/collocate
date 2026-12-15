import "@collocate/shared/theme.css";
import "./preview.css";

import { THEMES } from "@collocate/shared";
import type { Decorator, Preview } from "@storybook/react-vite";

/**
 * Renders each story in the theme picked in the toolbar, or in every theme side by side.
 * The theme CSS applies to any element with data-theme, so frames can differ.
 */
const withTheme: Decorator = (Story, context) => {
  const choice = context.globals.theme as string;
  const themes = choice === "all" ? THEMES.map((t) => t.id) : [choice];
  return (
    <div className="sb-themes">
      {themes.map((theme) => (
        <div key={theme} data-theme={theme} className="sb-frame">
          {choice === "all" && <p className="sb-frame-label">{theme}</p>}
          <Story />
        </div>
      ))}
    </div>
  );
};

const preview: Preview = {
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: "Theme, from design/themes.json",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        items: [
          ...THEMES.map((t) => ({ value: t.id, title: t.label })),
          { value: "all", title: "Side by side" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light" },
  parameters: { layout: "fullscreen" },
};

export default preview;
