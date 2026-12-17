import { installShellLangToggle } from "./shared/utils/languageSync";
import "./shared/styles/member-gymflow-shell.css";
import "./shared/styles/member-design-system.css";
import "./shared/styles/member-gymflow-polish.css";
import "./shared/styles/member-toolbar-polish.css";
import "./shared/styles/member-elevation-and-shimmer.css";
import { installLanguageObserver } from "./shared/utils/languageSync";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./shared/theme/tokens.css";
import "./shared/theme/components.css";
import "./shared/theme/ui-refined.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);


installLanguageObserver();
import "./shared/styles/member-visual-upgrade.css";
installShellLangToggle();
import "./shared/styles/member-complete-ux.css";
import "./shared/styles/gymai-design-system.css";
