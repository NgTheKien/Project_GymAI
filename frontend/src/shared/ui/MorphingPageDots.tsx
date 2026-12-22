import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "../i18n/LocaleContext";

interface MorphingPageDotsProps {
  total: number;
  activeIndex: number;
  onChange: (index: number) => void;
  ariaLabel?: string;
}

export function MorphingPageDots({
  total,
  activeIndex,
  onChange,
  ariaLabel,
}: MorphingPageDotsProps) {
  const { t } = useLocale();
  const reduced = useReducedMotion();

  if (total <= 1) return null;

  const safeActive = Math.max(0, Math.min(total - 1, activeIndex));

  return (
    <nav
      className="gf-page-dots"
      aria-label={ariaLabel ?? t("Phân trang", "Pagination")}
    >
      <button
        type="button"
        className="gf-page-dots__nav"
        disabled={safeActive <= 0}
        onClick={() => onChange(Math.max(0, safeActive - 1))}
        aria-label={t("Trang trước", "Previous page")}
      >
        ‹
      </button>

      <div className="gf-page-dots__list" role="tablist" aria-label={t("Chọn trang", "Select page")}>
        {Array.from({ length: total }, (_, idx) => {
          const isActive = idx === safeActive;
          return (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={t(`Trang ${idx + 1}/${total}`, `Page ${idx + 1} of ${total}`)}
              onClick={() => onChange(idx)}
              className="gf-page-dots__btn"
            >
              <motion.span
                className={`gf-page-dots__dot ${isActive ? "is-active" : ""}`}
                animate={{
                  width: isActive ? 24 : 8,
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 360, damping: 28 }
                }
              />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="gf-page-dots__nav"
        disabled={safeActive >= total - 1}
        onClick={() => onChange(Math.min(total - 1, safeActive + 1))}
        aria-label={t("Trang sau", "Next page")}
      >
        ›
      </button>
    </nav>
  );
}
