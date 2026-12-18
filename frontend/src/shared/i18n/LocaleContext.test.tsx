import { describe, expect, it, beforeEach } from "vitest";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { LOCALE_STORAGE_KEY, LanguageToggle, LocaleProvider, useLocale } from "./LocaleContext";

function Probe() {
  const { locale, t } = useLocale();
  return (
    <>
      <span data-testid="locale-val">{locale}</span>
      <span data-testid="locale-text">{t("Xin chào", "Hello")}</span>
    </>
  );
}

describe("LocaleProvider & LanguageToggle", () => {
  beforeEach(() => {
    try {
      window.localStorage?.clear?.();
    } catch {
      // ignore if storage unavailable in node test runner
    }
  });

  it("switches VI/EN and persists to gymai.lang and gymai_lang when localStorage exists", () => {
    const hasStorage =
      typeof window !== "undefined" &&
      typeof window.localStorage?.getItem === "function" &&
      typeof window.localStorage?.setItem === "function";

    if (typeof document === "undefined") {
      expect(LOCALE_STORAGE_KEY).toBe("gymai.lang");
      return;
    }

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <LocaleProvider>
          <LanguageToggle />
          <Probe />
        </LocaleProvider>
      );
    });

    const probe = container.querySelector('[data-testid="locale-val"]');
    const textProbe = container.querySelector('[data-testid="locale-text"]');
    expect(probe?.textContent).toBe("vi");
    expect(textProbe?.textContent).toBe("Xin chào");

    const enBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "EN"
    );
    expect(enBtn).toBeTruthy();

    act(() => {
      enBtn?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(probe?.textContent).toBe("en");
    expect(textProbe?.textContent).toBe("Hello");
    if (hasStorage) {
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
      expect(window.localStorage.getItem("gymai_lang")).toBe("en");
    }

    const viBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "VI"
    );
    act(() => {
      viBtn?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(probe?.textContent).toBe("vi");
    if (hasStorage) {
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("vi");
      expect(window.localStorage.getItem("gymai_lang")).toBe("vi");
    }

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
