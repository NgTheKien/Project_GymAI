import { useState } from "react";
import { BiomechanicalHudOverlay } from "../../shared/components/BiomechanicalHudOverlay";
import { useLocale } from "../../shared/i18n/LocaleContext";

export interface BeforeAfterSliderProps {
  initialPosition?: number;
}

export function BeforeAfterSlider({ initialPosition = 52 }: BeforeAfterSliderProps) {
  const { locale, t } = useLocale();
  const [pos, setPos] = useState<number>(initialPosition);
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);

  // Live interpolated telemetry synchronized with slider position (10..90 -> 0..1)
  const progress = Math.max(0, Math.min(1, (90 - pos) / 80));
  const kneeVal = Math.round((11 - progress * 7) * 10) / 10;
  const liveKneeDeviation =
    locale === "en" ? kneeVal.toFixed(1) : kneeVal.toFixed(1).replace(".", ",");
  const liveHipDepth = Math.round(78 + progress * 14);
  const isKneeSafe = kneeVal <= 8;
  const isSafeZone = isKneeSafe && liveHipDepth >= 88;

  return (
    <div className="gymai-compare" data-compare-pos={pos}>
      <div className="gymai-compare__header">
        <div>
          <div className="gymai-compare__eyebrow">
            {t("So sánh trực quan · Mô phỏng minh họa", "Visual comparison · Interactive simulation")}
          </div>
          <h2 className="gymai-compare__title">
            <span>{t("Tự tập không rõ lỗi", "Guessing form solo")}</span>
            <span className="gymai-compare__vs" aria-hidden="true">
              vs
            </span>
            <span className="gymai-compare__title-accent">
              {t("GymAI chỉ đúng lỗi + PT duyệt", "GymAI fault cues + PT sign-off")}
            </span>
          </h2>
          <p className="gymai-compare__sub">
            {t(
              "Kéo thanh trượt sang trái hoặc phải để xem góc gối & độ sâu hông nhảy số trực tiếp giữa tập theo cảm giác và phân tích có PT xác nhận.",
              "Drag the slider left or right to watch knee deviation & hip depth update live between solo training and PT-verified analysis."
            )}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`gymai-compare__toggle ${showSkeleton ? "gymai-compare__toggle--on" : ""}`}
            aria-pressed={showSkeleton}
            onClick={() => setShowSkeleton((prev) => !prev)}
          >
            {showSkeleton
              ? t("Khung xương 2D: Bật", "2D Skeleton: On")
              : t("Khung xương 2D: Tắt", "2D Skeleton: Off")}
          </button>
          <span className="gymai-compare__demo-pill">
            {t("MÔ PHỎNG MINH HỌA", "INTERACTIVE DEMO")}
          </span>
        </div>
      </div>

      <div className="gymai-compare__stage gymai-photo-dark-surface">
        {/* Left Layer (Underneath): Muted Grayscale — Tự tập không rõ lỗi */}
        <div className="gymai-compare__layer gymai-compare__layer--before">
          <img
            src="/images/hero-squat.png"
            alt=""
            aria-hidden="true"
            className="gymai-compare__ambient gymai-compare__ambient--before"
            draggable={false}
          />
          <img
            src="/images/hero-squat.png"
            alt="Tự tập Squat không rõ lỗi kỹ thuật"
            className="gymai-compare__img gymai-compare__img--before"
            draggable={false}
          />
          <div className="gymai-compare__scrim" aria-hidden="true" />
          <span className="gymai-compare__badge gymai-compare__badge--before">
            {t("TỰ TẬP KHÔNG RÕ LỖI", "SOLO GUESSWORK")}
          </span>
          <div className="gymai-compare__note gymai-compare__note--before">
            {t(
              "Khó tự biết hông hạ đủ sâu hay gối có bị đổ vào trong",
              "Hard to tell if hip depth is sufficient or knees cave inward"
            )}
          </div>
        </div>

        {/* Right Layer (Clipped Overlay): Vivid + Toggleable 2D Skeleton & HUD */}
        <div
          className="gymai-compare__layer gymai-compare__layer--after"
          style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
        >
          <img
            src="/images/hero-squat.png"
            alt=""
            aria-hidden="true"
            className="gymai-compare__ambient gymai-compare__ambient--after"
            draggable={false}
          />
          <img
            src="/images/hero-squat.png"
            alt="Phân tích Squat với GymAI chỉ đúng lỗi và Huấn luyện viên duyệt"
            className="gymai-compare__img gymai-compare__img--after-live"
            draggable={false}
          />
          <div className="gymai-compare__scrim" aria-hidden="true" />
          <div className="gymai-compare__sweep" aria-hidden="true" />

          {showSkeleton && (
            <>
              <svg
                className="gymai-compare__motion-svg"
                viewBox="0 0 600 420"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <line
                  x1="395"
                  y1="62"
                  x2="395"
                  y2="368"
                  stroke="rgba(74, 222, 128, 0.48)"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />
                <g className="gymai-compare__skeleton-loop">
                  <line x1="395" y1="112" x2="365" y2="206" stroke="rgba(255,255,255,0.82)" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="365" y1="206" x2="432" y2="254" stroke="#ff8a5b" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="432" y1="254" x2="398" y2="346" stroke="rgba(255,255,255,0.82)" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="395" cy="112" r="5" fill="#4ade80" stroke="#09090b" strokeWidth="1.5" />
                  <circle cx="365" cy="206" r="5.5" fill="#ff5a1f" stroke="#ffffff" strokeWidth="1.5" />
                  <circle cx="432" cy="254" r="6.5" fill="#ff5a1f" stroke="#ffffff" strokeWidth="1.6" />
                  <circle cx="398" cy="346" r="4.5" fill="#ffffff" stroke="#09090b" strokeWidth="1.5" />
                </g>
              </svg>
              <BiomechanicalHudOverlay preset="squat" hideStepPill />
            </>
          )}

          <span className="gymai-compare__badge gymai-compare__badge--after">
            {t("GYMAI CHỈ ĐÚNG LỖI + PT DUYỆT", "GYMAI FAULT CUES + PT VERIFIED")}
          </span>
          <div className="gymai-compare__note gymai-compare__note--after">
            <span className="gymai-pulse-dot" aria-hidden="true" />
            <span>{t("Phát hiện gối đổ 11° · PT xác nhận", "11° knee cave detected · PT confirmed")}</span>
          </div>
        </div>

        {/* Vertical Flame Orange Divider & Tactile Grab Handle */}
        <div
          className="gymai-compare__divider"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="gymai-compare__handle">↔</span>
        </div>

        {/* Full-Frame Invisible Range Input */}
        <input
          type="range"
          min={10}
          max={90}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={t("Kéo để so sánh trước và sau khi dùng GymAI", "Drag to compare before and after GymAI")}
          className="gymai-compare__range"
        />
      </div>

      {/* Live Synchronized Telemetry Bar beneath Slider */}
      <div className="gymai-compare-live" aria-live="polite">
        <div className="gymai-compare-live__item">
          <span className="gymai-compare-live__label">{t("Lệch trục gối (Live)", "Knee deviation (Live)")}</span>
          <span
            className={`gymai-compare-live__val tabular-nums ${
              isKneeSafe ? "gymai-compare-live__val--ok" : "gymai-compare-live__val--warn"
            }`}
          >
            {liveKneeDeviation}°
          </span>
          <span className="gymai-compare-live__hint">{t("Ngưỡng an toàn ≤ 8°", "Safe threshold ≤ 8°")}</span>
        </div>

        <div className="gymai-compare-live__item">
          <span className="gymai-compare-live__label">{t("Độ sâu hông (Live)", "Hip depth (Live)")}</span>
          <span
            className={`gymai-compare-live__val tabular-nums ${
              liveHipDepth >= 88 ? "gymai-compare-live__val--ok" : "gymai-compare-live__val--warn"
            }`}
          >
            {liveHipDepth}°
          </span>
          <span className="gymai-compare-live__hint">{t("Đạt chuẩn song song ≥ 88°", "Parallel depth ≥ 88°")}</span>
        </div>

        <div className="gymai-compare-live__item">
          <span className="gymai-compare-live__label">{t("Trạng thái mô phỏng", "Simulation status")}</span>
          <span
            className={`gymai-compare-live__pill ${
              isSafeZone ? "gymai-compare-live__pill--ok" : "gymai-compare-live__pill--warn"
            }`}
          >
            {isSafeZone
              ? t("Form đạt chuẩn · PT xác nhận", "Clean form · PT confirmed")
              : t("Đang lệch gối · Cần chỉnh ngay", "Knee valgus · Adjust form")}
          </span>
          <span className="gymai-compare-live__hint">{t("Kéo sang trái để xem form chuẩn", "Drag left to inspect clean form")}</span>
        </div>
      </div>
    </div>
  );
}
