import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./shared/theme/tokens.css";
import "./shared/theme/components.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
