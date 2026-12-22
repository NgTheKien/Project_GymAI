import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLocale } from "../i18n/LocaleContext";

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
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        return "dark";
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

type DocWithViewTransition = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

export function ThemeToggle() {
  const { t } = useLocale();
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);
  const buttonRef = useRef<HTMLButtonElement>(null);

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

  const toggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const doc = typeof document !== "undefined" ? (document as DocWithViewTransition) : null;

    if (!doc?.startViewTransition || reduce) {
      if (typeof document !== "undefined" && !reduce) {
        document.documentElement.classList.add("gymai-theme-transitioning");
        window.setTimeout(() => {
          document.documentElement.classList.remove("gymai-theme-transitioning");
        }, 320);
      }
      setTheme(next);
      applyTheme(next);
      return;
    }

    // Always anchor circle origin at the center of the toggle button in viewport coordinates (no scrollY)
    const rect = buttonRef.current?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const r = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      setTheme(next);
      applyTheme(next);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${r}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 450,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Ignore aborted view transitions on rapid toggles or unsupported browsers.
      });
  };

  const isDark = theme === "dark";

  return (
    <button
      ref={buttonRef}
      type="button"
      className="gymai-theme-icon-btn"
      onClick={toggleTheme}
      aria-pressed={!isDark}
      aria-label={
        isDark
          ? t("Chuyển sang giao diện sáng", "Switch to light mode")
          : t("Chuyển sang giao diện tối", "Switch to dark mode")
      }
      title={isDark ? t("Chế độ sáng", "Light mode") : t("Chế độ tối", "Dark mode")}
    >
      {isDark ? (
        <svg
          key="sun"
          className="gymai-theme-icon-svg"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg
          key="moon"
          className="gymai-theme-icon-svg"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      )}
    </button>
  );
}
