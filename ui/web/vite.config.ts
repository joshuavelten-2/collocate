import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// In development the app calls /v1 on its own origin and Vite forwards it to the
// collocation service, so the service needs no CORS setup (the gateway takes that on in
// milestone 8).
const collocationUrl = process.env.COLLOCATION_URL ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/v1": collocationUrl },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
