import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Storybook builds with this config too (via @storybook/react-vite).
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
