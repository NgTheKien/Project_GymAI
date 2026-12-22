import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "vi" | "en";
export const LOCALE_STORAGE_KEY = "gymai.lang";
const LEGACY_LANG_KEY = "gymai_lang";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (vi: string, en: string) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "vi",
  setLocale: () => {},
  toggleLocale: () => {},
  t: (vi) => vi,
});

function readStoredLocale(): Locale {
  if (typeof window !== "undefined") {
    try {
      const primary = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (primary === "en" || primary === "vi") return primary;
      const legacy = window.localStorage.getItem(LEGACY_LANG_KEY);
      if (legacy === "en" || legacy === "vi") return legacy;
    } catch {
      // Ignore storage restrictions.
    }
  }
  return "vi";
}

function writeStoredLocale(next: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = next;
    document.documentElement.setAttribute("data-lang", next);
    document.title =
      next === "en"
        ? "GymAI — AI Gym Biomechanics & Coach Review"
        : "GymAI — Phân tích Kỹ thuật Tập Gym bằng AI & PT";
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      window.localStorage.setItem(LEGACY_LANG_KEY, next);
    } catch {
      // Ignore storage restrictions.
    }
    window.dispatchEvent(new CustomEvent<Locale>("gymai-lang-change", { detail: next }));
    window.dispatchEvent(new CustomEvent<Locale>("gymai:lang-change", { detail: next }));
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  useEffect(() => {
    writeStoredLocale(locale);
    const onExternalLang = (ev: Event) => {
      const next = (ev as CustomEvent<Locale>).detail;
      if ((next === "vi" || next === "en") && next !== locale) {
        setLocaleState(next);
      }
    };
    window.addEventListener("gymai-lang-change", onExternalLang);
    window.addEventListener("gymai:lang-change", onExternalLang);
    return () => {
      window.removeEventListener("gymai-lang-change", onExternalLang);
      window.removeEventListener("gymai:lang-change", onExternalLang);
    };
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    writeStoredLocale(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "vi" ? "en" : "vi");
  }, [locale, setLocale]);

  const t = useCallback((vi: string, en: string) => (locale === "en" ? en : vi), [locale]);

  const value = useMemo(
    () => ({ locale, setLocale, toggleLocale, t }),
    [locale, setLocale, toggleLocale, t]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();

  return (
    <div
      className="gymai-lang-toggle"
      role="group"
      aria-label={locale === "en" ? "Language switcher" : "Chọn ngôn ngữ Tiếng Việt hoặc English"}
    >
      <button
        type="button"
        className={`gymai-lang-toggle__btn ${locale === "vi" ? "gymai-lang-toggle__btn--active" : ""}`}
        aria-pressed={locale === "vi"}
        onClick={() => setLocale("vi")}
      >
        VI
      </button>
      <button
        type="button"
        className={`gymai-lang-toggle__btn ${locale === "en" ? "gymai-lang-toggle__btn--active" : ""}`}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
    </div>
  );
}
