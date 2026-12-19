import { Link } from "react-router-dom";
import { LanguageToggle, useLocale } from "../i18n/LocaleContext";
import { LogoWordmark } from "./LogoWordmark";
import { ThemeToggle } from "./ThemeToggle";

export function NotFoundPage() {
  const { t } = useLocale();

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "var(--bg-canvas)",
        color: "var(--ink-primary)",
      }}
    >
      <header
        className="w-full border-b px-6 py-4 flex items-center justify-between gap-4"
        style={{
          background: "var(--bg-header)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <Link to="/" aria-label="GymAI Home">
          <LogoWordmark size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <section
          className="w-full rounded-2xl border p-8 sm:p-10 text-center flex flex-col items-center gap-4"
          style={{
            maxWidth: 480,
            background: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <span
            className="tabular-nums rounded-full px-3 py-1 text-xs font-semibold border"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-strong)",
              color: "var(--brand-pine)",
            }}
          >
            404 · {t("Không tìm thấy trang", "Page not found")}
          </span>

          <h1
            style={{
              margin: 0,
              fontSize: "clamp(26px, 4vw, 34px)",
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
              color: "var(--ink-primary)",
            }}
          >
            {t("Đường dẫn này không tồn tại.", "This route does not exist.")}
          </h1>

          <p
            style={{
              margin: 0,
              fontSize: 14.5,
              lineHeight: 1.6,
              color: "var(--ink-secondary)",
              maxWidth: 380,
            }}
          >
            {t(
              "Trang bạn tìm có thể đã đổi địa chỉ hoặc không nằm trong không gian làm việc GymAI.",
              "The page you requested may have moved or is not part of the GymAI workspace."
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <Link
              to="/"
              data-volt-btn="true"
              className="inline-flex items-center justify-center rounded-xl px-5 text-sm font-medium"
              style={{
                height: 44,
                minHeight: 44,
                background: "var(--btn-primary)",
                color: "var(--btn-primary-ink)",
              }}
            >
              {t("← Về trang chủ", "← Back to Home")}
            </Link>
            <Link
              to="/atlas"
              className="inline-flex items-center justify-center rounded-xl border px-5 text-sm font-medium"
              style={{
                height: 44,
                minHeight: 44,
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--ink-primary)",
              }}
            >
              {t("Kho bài tập", "Exercise Atlas")}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
