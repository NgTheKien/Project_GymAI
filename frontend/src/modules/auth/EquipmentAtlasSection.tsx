import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  ATLAS_EXERCISES,
  countExercisesForEquipment,
  EQUIPMENT_LIST,
  type EquipmentId,
} from "../atlas/trainingAtlasData";

export function EquipmentAtlasSection() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<EquipmentId>(EQUIPMENT_LIST[0].id);

  const selected = EQUIPMENT_LIST.find((item) => item.id === activeId) ?? EQUIPMENT_LIST[0];
  const selectedCount = countExercisesForEquipment(selected.id);

  const formatCount = (count: number) =>
    isEn ? `${count} ${count === 1 ? "exercise" : "exercises"}` : `${count} bài tập`;

  return (
    <section
      id="dung-cu"
      className="w-full mx-auto px-6 py-16 md:py-20"
      style={{ maxWidth: 1280 }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <h2
            style={{
              margin: "0 0 8px",
              fontSize: "clamp(24px, 3vw, 32px)",
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
              color: "var(--ink-primary)",
            }}
          >
            {t("Khám phá theo dụng cụ tập", "Explore by equipment")}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: 15,
              color: "var(--ink-secondary)",
              maxWidth: 620,
              lineHeight: 1.55,
            }}
          >
            {t(
              `Tra cứu nhanh ${ATLAS_EXERCISES.length} bài tập chuẩn kỹ thuật theo ${EQUIPMENT_LIST.length} loại dụng cụ phổ biến tại phòng gym.`,
              `Browse ${ATLAS_EXERCISES.length} form-guided exercises across ${EQUIPMENT_LIST.length} common gym equipment types.`
            )}
          </p>
        </div>

        <Link
          to="/atlas"
          className="text-sm font-medium"
          style={{ color: "var(--brand-pine)" }}
        >
          {t(`Mở toàn bộ ${ATLAS_EXERCISES.length} bài tập →`, `Browse all ${ATLAS_EXERCISES.length} exercises →`)}
        </Link>
      </div>

      {/* Mobile horizontal chip selector (< 900px) */}
      <div
        className="flex md:hidden gap-2 overflow-x-auto pb-3 mb-4"
        role="tablist"
        aria-label={t("Chọn dụng cụ xem nhanh", "Select equipment to preview")}
      >
        {EQUIPMENT_LIST.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(item.id)}
              style={{
                minHeight: 34,
                padding: "6px 12px",
                borderRadius: 9999,
                border: `1px solid ${isActive ? "var(--brand-primary)" : "var(--border-hairline)"}`,
                background: isActive ? "var(--brand-primary)" : "var(--bg-surface)",
                color: isActive ? "var(--btn-primary-ink)" : "var(--ink-secondary)",
                fontSize: 13,
                fontWeight: 500,
                whiteSpace: "nowrap",
                cursor: "pointer",
              }}
            >
              {isEn ? item.nameEn : item.name}
            </button>
          );
        })}
      </div>

      {/* Desktop 2-column Pentagram directory (Left: 1px hairline list, Right: mask-reveal preview) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div
          className="hidden md:block md:col-span-7 border-t"
          style={{ borderColor: "var(--border-hairline)" }}
          role="listbox"
          aria-label={t("Danh sách 13 loại dụng cụ", "13 equipment types")}
        >
          {EQUIPMENT_LIST.map((item) => {
            const isActive = item.id === activeId;
            const count = countExercisesForEquipment(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onMouseEnter={() => setActiveId(item.id)}
                onFocus={() => setActiveId(item.id)}
                onClick={() => setActiveId(item.id)}
                className="w-full flex items-center justify-between gap-4 px-3 py-3.5 text-left border-b cursor-pointer"
                style={{
                  minHeight: 46,
                  background: isActive ? "var(--bg-subtle)" : "transparent",
                  borderColor: "var(--border-hairline)",
                  transition: "background-color var(--ease-ui)",
                }}
              >
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? "var(--ink-primary)" : "var(--ink-secondary)",
                  }}
                >
                  {isEn ? item.nameEn : item.name}
                </span>

                <span className="inline-flex items-center gap-4 shrink-0">
                  <span
                    className="tabular-nums"
                    style={{ fontSize: 13, color: "var(--ink-muted)" }}
                  >
                    {formatCount(count)}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      fontSize: 14,
                      color: isActive ? "var(--brand-pine)" : "var(--ink-muted)",
                    }}
                  >
                    →
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Sticky exhibition preview panel with Pentagram mask reveal + subtle zoom */}
        <aside
          className="md:col-span-5 md:sticky md:top-20 rounded-lg border overflow-hidden"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div
            className="relative w-full overflow-hidden border-b flex items-center justify-center"
            style={{
              aspectRatio: "16 / 10",
              background: "var(--bg-subtle)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={selected.id}
                src={selected.previewImage}
                alt={isEn ? selected.nameEn : selected.name}
                initial={
                  reduced
                    ? false
                    : { clipPath: "inset(0 0 100% 0)", scale: 1.05, opacity: 0.7 }
                }
                animate={{ clipPath: "inset(0 0 0% 0)", scale: 1, opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full object-cover block"
              />
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${selected.id}-${locale}`}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="p-5 flex flex-col gap-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3
                  style={{
                    margin: 0,
                    fontSize: 18,
                    fontWeight: 600,
                    letterSpacing: "-0.015em",
                    color: "var(--ink-primary)",
                  }}
                >
                  {isEn ? selected.nameEn : selected.name}
                </h3>
                <span
                  className="tabular-nums"
                  style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-muted)" }}
                >
                  {formatCount(selectedCount)}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                {isEn ? selected.descriptionEn : selected.description}
              </p>

              <p
                style={{
                  margin: 0,
                  paddingTop: 10,
                  borderTop: "1px solid var(--border-hairline)",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  color: "var(--brand-pine)",
                }}
              >
                {isEn ? selected.safetyNoteEn : selected.safetyNote}
              </p>

              <div className="pt-2">
                <Link
                  to={`/atlas?equipment=${selected.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {t("Xem bài tập →", "View exercises →")}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </aside>
      </div>
    </section>
  );
}
