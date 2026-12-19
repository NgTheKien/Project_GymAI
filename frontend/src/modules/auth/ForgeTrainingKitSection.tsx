import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SlidingNumber } from "../../shared/ui/MotionPrimitives";
import { useAuth } from "./AuthContext";

type SessionPresetId = "all" | "squat" | "bench" | "deadlift" | "starter";

interface KitItem {
  id: string;
  category: string;
  metric: string;
  name: string;
  cue: string;
  image?: string;
  iconType?: "camera" | "shield" | "log" | "coach";
}

interface SessionPreset {
  id: SessionPresetId;
  label: string;
  titleLines: [string, string];
  items: string[];
}

function LabTileGlyph({ type }: { type: NonNullable<KitItem["iconType"]> }) {
  if (type === "camera") {
    return (
      <svg viewBox="0 0 64 44" className="w-12 h-9" aria-hidden="true">
        <rect x="10" y="8" width="44" height="28" rx="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="32" cy="22" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="32" cy="22" r="2.5" fill="var(--brand-pine)" />
        <circle cx="47" cy="14" r="1.8" fill="var(--brand-pine)" />
      </svg>
    );
  }
  if (type === "shield") {
    return (
      <svg viewBox="0 0 64 44" className="w-12 h-9" aria-hidden="true">
        <path
          d="M32 5 L48 11 V22 C48 31 41 37 32 40 C23 37 16 31 16 22 V11 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M25.5 22.5 L30 27 L39.5 17.5" fill="none" stroke="var(--brand-pine)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === "log") {
    return (
      <svg viewBox="0 0 64 44" className="w-12 h-9" aria-hidden="true">
        <rect x="12" y="7" width="40" height="30" rx="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <line x1="20" y1="16" x2="36" y2="16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="20" y1="22" x2="44" y2="22" stroke="var(--brand-pine)" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="20" y1="28" x2="31" y2="28" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 44" className="w-12 h-9" aria-hidden="true">
      <circle cx="24" cy="17" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13 35 C13 28 35 28 35 35" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M39 20 L44 25 L53 15" fill="none" stroke="var(--brand-pine)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ForgeTrainingKitSection() {
  const { t } = useLocale();
  const reduced = useReducedMotion();
  const { user } = useAuth();

  const kitItems: KitItem[] = useMemo(
    () => [
      {
        id: "barbell",
        category: t("DỤNG CỤ", "EQUIPMENT"),
        metric: "20 kg",
        name: t("Thanh đòn & Giá Squat", "Barbell & Squat Rack"),
        cue: t("Chốt an toàn ngang đáy Squat", "Safety pins at squat depth"),
        image: "/exercise-img/Barbell_Squat/0.jpg",
      },
      {
        id: "bench",
        category: t("DỤNG CỤ", "EQUIPMENT"),
        metric: "55°",
        name: t("Ghế tập Bench", "Flat Weight Bench"),
        cue: t("Góc khuỷu & 5 điểm tựa", "Elbow tuck & 5-point contact"),
        image: "/exercise-img/Barbell_Bench_Press_-_Medium_Grip/0.jpg",
      },
      {
        id: "dumbbell",
        category: t("DỤNG CỤ", "EQUIPMENT"),
        metric: "2×",
        name: t("Tạ đơn cân bằng", "Unilateral Dumbbells"),
        cue: t("Sửa lệch trục hai bên", "Fix left-right asymmetry"),
        image: "/exercise-img/Dumbbell_Bench_Press/0.jpg",
      },
      {
        id: "cable",
        category: t("DỤNG CỤ", "EQUIPMENT"),
        metric: "360°",
        name: t("Máy kéo cáp phụ trợ", "Cable Pulley Accessory"),
        cue: t("Ổn định vai & lưng trên", "Scapular & upper-back lock"),
        image: "/exercise-img/Cable_Crossover/0.jpg",
      },
      {
        id: "camera33",
        category: "MEDIAPIPE",
        metric: "33",
        name: t("Theo dõi 33 khớp", "33-Joint Pose Tracking"),
        cue: t("Đo góc hông, gối, lưng real-time", "Live hip, knee & spine angles"),
        iconType: "camera",
      },
      {
        id: "br02",
        category: "BR-02",
        metric: "0 MB",
        name: t("0 video lên server", "Zero Raw Upload"),
        cue: t("Xử lý cục bộ ngay trên trình duyệt", "Processed strictly in browser"),
        iconType: "shield",
      },
      {
        id: "epley",
        category: "1RM",
        metric: "1RM",
        name: t("Nhật ký 1RM Epley", "Epley 1RM & Deload"),
        cue: t("Tách câu tiếng Việt thành set/rep", "Parses natural-language logs"),
        iconType: "log",
      },
      {
        id: "pt",
        category: "COACH",
        metric: "PT",
        name: t("PT duyệt khung xương", "Coach Replay Review"),
        cue: t("So sánh 2 buổi & ghi chú chuẩn", "Side-by-side cue verification"),
        iconType: "coach",
      },
    ],
    [t]
  );

  const presets: SessionPreset[] = useMemo(
    () => [
      {
        id: "all",
        label: t("Tất cả", "All kit"),
        titleLines: [t("Tập chuẩn hơn,", "Lift sharper,"), t("mỗi buổi tập.", "every session.")],
        items: kitItems.map((item) => item.id),
      },
      {
        id: "squat",
        label: t("Ngày Chân · Squat", "Squat Day"),
        titleLines: [t("Hạ sâu chuẩn,", "Hit full depth,"), t("gối vững trục.", "knees tracked.")],
        items: ["barbell", "camera33", "br02", "epley", "pt"],
      },
      {
        id: "bench",
        label: t("Ngày Đẩy · Bench", "Bench Day"),
        titleLines: [t("Đường đòn gọn,", "Clean bar path,"), t("vai an toàn.", "safe shoulders.")],
        items: ["bench", "dumbbell", "camera33", "br02", "epley"],
      },
      {
        id: "deadlift",
        label: t("Ngày Kéo · Deadlift", "Deadlift Day"),
        titleLines: [t("Lưng trung lập,", "Neutral spine,"), t("kéo dứt khoát.", "locked pull.")],
        items: ["barbell", "cable", "camera33", "br02", "pt"],
      },
      {
        id: "starter",
        label: t("Buổi đầu tiên", "First Session"),
        titleLines: [t("10 giây đặt máy,", "10s camera setup,"), t("sửa 1 lỗi chính.", "fix 1 key fault.")],
        items: ["barbell", "dumbbell", "camera33", "br02", "epley", "pt"],
      },
    ],
    [kitItems, t]
  );

  const [activePreset, setActivePreset] = useState<SessionPresetId>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>(() => kitItems.map((i) => i.id));
  const [isCustom, setIsCustom] = useState(false);

  const currentPreset = presets.find((p) => p.id === activePreset) ?? presets[0];

  const handleSelectPreset = (preset: SessionPreset) => {
    setActivePreset(preset.id);
    setSelectedIds(preset.items);
    setIsCustom(false);
  };

  const handleToggleItem = (id: string) => {
    setIsCustom(true);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const primaryHref = user ? "/member/video" : "/register";

  return (
    <section
      id="bo-buoi-tap"
      className="w-full mx-auto px-6 py-16 md:py-20 border-t"
      style={{ maxWidth: 1280, borderColor: "var(--border-hairline)" }}
      aria-label={t("Chọn bộ công cụ cho buổi tập", "Interactive training kit builder")}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column — Dynamic Forge Copy + Session Picker */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: "var(--brand-pine)" }}
            >
              {t("PHỐI HỢP BUỔI TẬP THỰC TẾ", "SESSION KIT BUILDER")}
            </span>
            <span className="tabular-nums text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
              <SlidingNumber value={selectedIds.length} decimals={0} /> / {kitItems.length}{" "}
              {t("mục đã chọn", "selected")}
            </span>
          </div>

          <div style={{ minHeight: 84 }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2
                key={isCustom ? `custom-${selectedIds.length > 0 ? activePreset : "empty"}` : currentPreset.id}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  margin: 0,
                  fontSize: "clamp(28px, 3.2vw, 38px)",
                  fontWeight: 600,
                  letterSpacing: "-0.028em",
                  lineHeight: 1.08,
                  color: "var(--ink-primary)",
                }}
              >
                <span className="block">{currentPreset.titleLines[0]}</span>
                <span className="block" style={{ color: "var(--brand-pine)" }}>
                  {currentPreset.titleLines[1]}
                </span>
              </motion.h2>
            </AnimatePresence>
          </div>

          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--ink-secondary)" }}>
            {t(
              "Chọn nhanh mục tiêu buổi tập để lọc đúng dụng cụ, góc đặt máy 33 khớp và quy trình theo dõi 1RM phù hợp.",
              "Pick your training focus to highlight the right equipment, 33-joint camera setup, and 1RM tracking flow."
            )}
          </p>

          <div>
            <div
              className="text-xs font-semibold mb-2.5"
              style={{ color: "var(--ink-primary)" }}
            >
              {t("Hôm nay bạn tập buổi nào?", "What are you training today?")}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("Chọn mục tiêu buổi tập", "Select training preset")}>
              {presets.map((preset) => {
                const isActive = !isCustom && activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    data-volt-btn={isActive ? "true" : undefined}
                    onClick={() => handleSelectPreset(preset)}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                    style={{
                      minHeight: 34,
                      background: isActive ? "var(--btn-primary)" : "var(--bg-surface)",
                      borderColor: isActive ? "var(--btn-primary)" : "var(--border-strong)",
                      color: isActive ? "var(--btn-primary-ink)" : "var(--ink-primary)",
                      transition: "background-color var(--ease-ui), border-color var(--ease-ui), color var(--ease-ui)",
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={primaryHref}
              data-volt-btn="true"
              className="inline-flex items-center justify-center rounded-xl px-5 text-sm font-medium"
              style={{
                height: 44,
                background: "var(--btn-primary)",
                color: "var(--btn-primary-ink)",
                transition: "background-color var(--ease-ui)",
              }}
            >
              {user
                ? t("Mở máy quay phân tích →", "Open live pose analyzer →")
                : t("Bắt đầu với bộ đã chọn →", "Start with selected kit →")}
            </Link>

            <Link
              to="/atlas"
              className="inline-flex items-center justify-center rounded-xl border px-4 text-sm font-medium"
              style={{
                height: 44,
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--ink-primary)",
              }}
            >
              {t("Xem 57 bài tập", "Browse 57 exercises")}
            </Link>
          </div>

          <div
            className="pt-3 border-t flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs"
            style={{ borderColor: "var(--border-hairline)", color: "var(--ink-muted)" }}
          >
            <span>✓ {t("33 khớp cục bộ", "33 local joints")}</span>
            <span>✓ {t("0 video lên server", "Zero raw upload")}</span>
            <span>✓ {t("PT duyệt trực tiếp", "Coach verification")}</span>
          </div>
        </div>

        {/* Right Column — Interactive Flat-Lay Kit Board */}
        <div className="lg:col-span-7">
          <div className="gymai-forge-board">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <span className="text-xs font-medium" style={{ color: "var(--ink-secondary)" }}>
                {t("Chạm vào từng ô để thêm hoặc bỏ khỏi buổi tập", "Tap any tile to add or remove from your session")}
              </span>
              {isCustom && (
                <button
                  type="button"
                  onClick={() => handleSelectPreset(presets[0])}
                  className="text-xs font-medium underline cursor-pointer"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--brand-pine)",
                    padding: 0,
                  }}
                >
                  {t("Đặt lại tất cả", "Reset all")}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kitItems.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const isAllActive = !isCustom && activePreset === "all";
                const tileState = isSelected
                  ? isAllActive
                    ? ""
                    : "is-selected"
                  : "is-dimmed";

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleToggleItem(item.id)}
                    className={`gymai-forge-tile text-left ${tileState}`.trim()}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-[0.06em]"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {item.category}
                      </span>
                      <span
                        className="tabular-nums text-[11px] font-semibold"
                        style={{ color: isSelected ? "var(--brand-pine)" : "var(--ink-muted)" }}
                      >
                        {item.metric}
                      </span>
                    </div>

                    <div
                      className="w-full rounded-lg overflow-hidden border flex items-center justify-center my-2"
                      style={{
                        aspectRatio: "16 / 10",
                        background: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <LabTileGlyph type={item.iconType ?? "camera"} />
                      )}
                    </div>

                    <div className="w-full">
                      <div
                        className="text-[13px] font-semibold leading-snug mb-0.5"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {item.name}
                      </div>
                      <div
                        className="text-[11px] leading-snug"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {item.cue}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
