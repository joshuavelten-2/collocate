import "@collocate/shared/tokens.css";
import "./global.css";

import { HttpCollocationApi } from "@collocate/shared";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";

const api = new HttpCollocationApi(
  import.meta.env.VITE_API_URL ?? window.location.origin,
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App api={api} />
  </StrictMode>,
);
