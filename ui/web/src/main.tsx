import "@collocate/shared/theme.css";
import "./global.css";

import { HttpCollocationApi } from "@collocate/shared";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { applyTheme, savedTheme } from "./theme";

// Before the first render, so a saved dark theme doesn't flash light.
applyTheme(savedTheme());

const api = new HttpCollocationApi(
  import.meta.env.VITE_API_URL ?? window.location.origin,
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App api={api} />
  </StrictMode>,
);
