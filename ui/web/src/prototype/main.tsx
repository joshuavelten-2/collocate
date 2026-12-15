// PROTOTYPE entry: http://localhost:5173/prototype.html?variant=A|B|C (dev server only).
import "@collocate/shared/theme.css";
import "../global.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { applyTheme, savedTheme } from "../theme";
import { LiveEditorPrototype } from "./LiveEditorPrototype";

applyTheme(savedTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LiveEditorPrototype />
  </StrictMode>,
);
