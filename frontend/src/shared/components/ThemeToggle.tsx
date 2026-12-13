import { useEffect, useState } from "react";

export type ThemeMode = "dark" | "light";
export const THEME_STORAGE_KEY = "gymai.theme";

export function resolveInitialTheme(): ThemeMode {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") {
      return attr;
    }
  }
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        return saved;
      }
      if (
        saved === "system" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: light)").matches
      ) {
        return "light";
      }
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
  }
  return "light";
}

export const THEME_CHANGE_EVENT = "gymai-theme-change";

export function applyTheme(mode: ThemeMode): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = mode;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors.
    }
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: mode }));
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);

  useEffect(() => {
    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "dark" || next === "light") {
        setTheme(next);
      }
    };
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
  }, []);

  const selectTheme = (mode: ThemeMode) => {
    setTheme(mode);
    applyTheme(mode);
  };

  return (
    <div
      className="gymai-theme-toggle"
      role="group"
      aria-label="Chọn giao diện sáng hoặc tối"
    >
      <button
        type="button"
        className={`gymai-theme-toggle__btn ${
          theme === "dark" ? "gymai-theme-toggle__btn--active" : ""
        }`}
        aria-pressed={theme === "dark"}
        onClick={() => selectTheme("dark")}
      >
        Tối
      </button>
      <button
        type="button"
        className={`gymai-theme-toggle__btn ${
          theme === "light" ? "gymai-theme-toggle__btn--active" : ""
        }`}
        aria-pressed={theme === "light"}
        onClick={() => selectTheme("light")}
      >
        Sáng
      </button>
    </div>
  );
}
