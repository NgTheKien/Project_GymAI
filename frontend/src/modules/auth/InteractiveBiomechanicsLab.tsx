import { useState } from "react";
import { useLocale, type Locale } from "../../shared/i18n/LocaleContext";

export type LabExerciseId = "squat" | "bench" | "deadlift";

export interface LabMetric {
  id: string;
  label: string;
  value: string;
  cue: string;
  alert?: boolean;
  /** Normalized SVG coordinates on 600x360 Lab viewport */
  cx: number;
  cy: number;
}

export interface LabExercisePreset {
  id: LabExerciseId;
  name: string;
  image: string;
  alt: string;
  metrics: [LabMetric, LabMetric, LabMetric];
  skeletonLines: Array<[number, number, number, number]>;
}

export const LAB_EXERCISES: Record<LabExerciseId, LabExercisePreset> = {
  squat: {
    id: "squat",
    name: "Squat",
    image: "/images/hero-squat.png",
    alt: "Phân tích kỹ thuật Squat trong khung Carbon & Volt Lab",
    metrics: [
      {
        id: "hip",
        label: "Hông",
        value: "88°",
        cue: "Độ sâu hông đạt ngưỡng song song chuẩn (≤ 90°), giữ ngực mở ổn định.",
        cx: 270,
        cy: 175,
      },
      {
        id: "knee",
        label: "Gối",
        value: "11°",
        cue: "Mở nhẹ mũi chân 10° và chủ động đẩy hai gối ra ngoài theo trục mũi chân khi đứng lên.",
        alert: true,
        cx: 336,
        cy: 224,
      },
      {
        id: "tempo",
        label: "Nhịp",
        value: "3,1s",
        cue: "Nhịp hạ 2 giây và đẩy lên 1 giây giúp kiểm soát lực ở đáy nhịp tốt hơn.",
        cx: 312,
        cy: 102,
      },
    ],
    skeletonLines: [
      [312, 102, 270, 175],
      [270, 175, 336, 224],
      [336, 224, 304, 306],
      [312, 102, 344, 146],
    ],
  },
  bench: {
    id: "bench",
    name: "Bench Press",
    image: "/images/bench-press.png",
    alt: "Phân tích kỹ thuật Bench Press trong khung Carbon & Volt Lab",
    metrics: [
      {
        id: "elbow",
        label: "Khuỷu tay",
        value: "78°",
        cue: "Khép khuỷu tay về khoảng 55° so với thân người để giảm áp lực lên khớp vai trước.",
        alert: true,
        cx: 334,
        cy: 174,
      },
      {
        id: "depth",
        label: "Độ sâu",
        value: "96%",
        cue: "Thanh đòn chạm sát ngực giữa gọn gàng, không nảy ngực ở đáy nhịp.",
        cx: 294,
        cy: 146,
      },
      {
        id: "tempo",
        label: "Nhịp",
        value: "1,8s",
        cue: "Giữ bả vai ghìm chặt xuống ghế suốt pha hạ và đẩy thanh đòn lên đều hai bên.",
        cx: 248,
        cy: 178,
      },
    ],
    skeletonLines: [
      [248, 178, 294, 146],
      [294, 146, 334, 174],
      [334, 174, 356, 118],
      [248, 178, 198, 194],
    ],
  },
  deadlift: {
    id: "deadlift",
    name: "Deadlift",
    image: "/images/deadlift.png",
    alt: "Phân tích kỹ thuật Deadlift trong khung Carbon & Volt Lab",
    metrics: [
      {
        id: "spine",
        label: "Lưng dưới",
        value: "18°",
        cue: "Hít sâu gồng bụng và kéo bả vai về sau để khóa lưng thẳng trước khi rời sàn.",
        alert: true,
        cx: 286,
        cy: 152,
      },
      {
        id: "hip",
        label: "Hông",
        value: "64°",
        cue: "Góc hông khởi phát tối ưu, giữ thanh đòn đi sát ống chân trong suốt pha kéo.",
        cx: 248,
        cy: 184,
      },
      {
        id: "tempo",
        label: "Nhịp",
        value: "2,4s",
        cue: "Đạp mạnh gót chân xuống sàn và siết mông khóa hông gọn ở đỉnh nhịp.",
        cx: 326,
        cy: 112,
      },
    ],
    skeletonLines: [
      [326, 112, 286, 152],
      [286, 152, 248, 184],
      [248, 184, 304, 248],
      [304, 248, 294, 314],
      [326, 112, 332, 224],
    ],
  },
};

const LAB_EXERCISES_EN: Record<LabExerciseId, LabExercisePreset> = {
  squat: {
    ...LAB_EXERCISES.squat,
    alt: "Squat technique analysis inside Carbon & Volt Lab viewport",
    metrics: [
      {
        id: "hip",
        label: "Hip",
        value: "88°",
        cue: "Hip depth meets the parallel standard (≤ 90°) with a stable torso angle.",
        cx: 270,
        cy: 175,
      },
      {
        id: "knee",
        label: "Knee",
        value: "11°",
        cue: "Turn toes out 10° and actively drive both knees outward over your toes on ascent.",
        alert: true,
        cx: 336,
        cy: 224,
      },
      {
        id: "tempo",
        label: "Tempo",
        value: "3.1s",
        cue: "A 2-second descent and 1-second drive keeps tension controlled out of the hole.",
        cx: 312,
        cy: 102,
      },
    ],
  },
  bench: {
    ...LAB_EXERCISES.bench,
    alt: "Bench Press technique analysis inside Carbon & Volt Lab viewport",
    metrics: [
      {
        id: "elbow",
        label: "Elbow",
        value: "78°",
        cue: "Tuck elbows closer to 55° relative to your torso to reduce anterior shoulder load.",
        alert: true,
        cx: 334,
        cy: 174,
      },
      {
        id: "depth",
        label: "Depth",
        value: "96%",
        cue: "Clean mid-chest touch without bouncing off the sternum at the bottom.",
        cx: 294,
        cy: 146,
      },
      {
        id: "tempo",
        label: "Tempo",
        value: "1.8s",
        cue: "Keep shoulder blades retracted on the bench for an even, balanced bar path.",
        cx: 248,
        cy: 178,
      },
    ],
  },
  deadlift: {
    ...LAB_EXERCISES.deadlift,
    alt: "Deadlift technique analysis inside Carbon & Volt Lab viewport",
    metrics: [
      {
        id: "spine",
        label: "Lumbar",
        value: "18°",
        cue: "Brace your core and pack your lats back to lock a neutral spine before pulling.",
        alert: true,
        cx: 286,
        cy: 152,
      },
      {
        id: "hip",
        label: "Hip",
        value: "64°",
        cue: "Optimal starting hinge angle; keep the bar gliding close to your shins.",
        cx: 248,
        cy: 184,
      },
      {
        id: "tempo",
        label: "Tempo",
        value: "2.4s",
        cue: "Push through the floor evenly and finish with a crisp glute lockout at the top.",
        cx: 326,
        cy: 112,
      },
    ],
  },
};

const LAB_BY_LOCALE: Record<Locale, Record<LabExerciseId, LabExercisePreset>> = {
  vi: LAB_EXERCISES,
  en: LAB_EXERCISES_EN,
};

const EXERCISE_ORDER: LabExerciseId[] = ["squat", "bench", "deadlift"];

export interface InteractiveBiomechanicsLabProps {
  initialExercise?: LabExerciseId;
}

export function InteractiveBiomechanicsLab({
  initialExercise = "squat",
}: InteractiveBiomechanicsLabProps) {
  const { locale, t } = useLocale();
  const [activeId, setActiveId] = useState<LabExerciseId>(initialExercise);
  const [aiEnabled, setAiEnabled] = useState<boolean>(true);
  const [selectedMetricIdx, setSelectedMetricIdx] = useState<number>(1);

  const exercises = LAB_BY_LOCALE[locale];
  const current = exercises[activeId];
  const activeMetric = current.metrics[selectedMetricIdx] ?? current.metrics[0];

  const handleExerciseChange = (next: LabExerciseId) => {
    setActiveId(next);
    const alertIndex = exercises[next].metrics.findIndex((m) => m.alert);
    setSelectedMetricIdx(alertIndex >= 0 ? alertIndex : 0);
  };

  return (
    <div
      data-active-exercise={current.id}
      className="rounded-xl overflow-hidden border"
      style={{
        background: "var(--lab-void)",
        borderColor: "var(--lab-border)",
        color: "var(--lab-ink)",
      }}
    >
      {/* Minimal top bar: underlined exercise tabs + 1 AI toggle switch */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b"
        style={{
          background: "var(--lab-surface)",
          borderColor: "var(--lab-border)",
        }}
      >
        <div
          className="flex items-center gap-6"
          role="tablist"
          aria-label={t("Chọn bài tập phân tích", "Select exercise to analyze")}
        >
          {EXERCISE_ORDER.map((id) => {
            const preset = exercises[id];
            const isActive = id === activeId;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleExerciseChange(id)}
                style={{
                  minHeight: 36,
                  padding: "4px 0",
                  background: "transparent",
                  border: "none",
                  borderBottom: isActive ? "2px solid var(--brand-volt)" : "2px solid transparent",
                  color: isActive ? "var(--lab-ink)" : "#A1A1AA",
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  cursor: "pointer",
                  transition: "color var(--ease-ui), border-color var(--ease-ui)",
                }}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={aiEnabled}
          onClick={() => setAiEnabled((prev) => !prev)}
          className="inline-flex items-center gap-2.5 text-sm font-medium cursor-pointer"
          style={{
            minHeight: 36,
            padding: "4px 2px",
            background: "transparent",
            border: "none",
            color: "var(--lab-ink)",
          }}
        >
          <span style={{ color: "#A1A1AA", fontSize: 13 }}>
            {t("Phân tích AI:", "AI Analysis:")}
          </span>
          <span
            style={{
              color: aiEnabled ? "var(--brand-volt)" : "#A1A1AA",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {aiEnabled ? t("Bật", "On") : t("Tắt", "Off")}
          </span>
          <span
            aria-hidden="true"
            style={{
              width: 38,
              height: 22,
              borderRadius: 9999,
              padding: 2,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: aiEnabled ? "flex-end" : "flex-start",
              background: aiEnabled ? "var(--brand-volt)" : "#262626",
              border: "1px solid rgba(255,255,255,0.16)",
              transition: "background-color var(--ease-ui)",
            }}
          >
            <span
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: aiEnabled ? "#141413" : "#A1A1AA",
              }}
            />
          </span>
        </button>
      </div>

      {/* Main Lab Viewport: Lifter image + toggleable 2D Volt Lime skeleton */}
      <div
        role="tabpanel"
        aria-label={t(`Khung phân tích ${current.name}`, `${current.name} analysis viewport`)}
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: "16 / 9",
          maxHeight: 460,
          background: "var(--lab-void)",
        }}
      >
        <img
          src={current.image}
          alt={current.alt}
          className="w-full h-full object-cover block"
          style={{
            opacity: aiEnabled ? 0.82 : 0.96,
            filter: aiEnabled ? "saturate(0.88) contrast(1.04)" : "none",
            transition: "opacity var(--ease-view), filter var(--ease-view)",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            background: aiEnabled
              ? "linear-gradient(180deg, rgba(10,10,10,0.18) 0%, rgba(10,10,10,0.52) 100%)"
              : "linear-gradient(180deg, rgba(10,10,10,0.06) 0%, rgba(10,10,10,0.28) 100%)",
          }}
        />

        {aiEnabled && (
          <svg
            viewBox="0 0 600 360"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {/* Subtle biomechanical vertical plumb */}
            <line
              x1={current.metrics[0].cx}
              y1="36"
              x2={current.metrics[0].cx}
              y2="332"
              stroke="rgba(184, 242, 44, 0.24)"
              strokeWidth="1.2"
              strokeDasharray="4 5"
            />

            {/* Crisp #B8F22C 2D skeleton lines */}
            {current.skeletonLines.map(([x1, y1, x2, y2], idx) => (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#B8F22C"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ))}

            {/* Interactive joint markers: #0099FF selected, #F87171 fault, #B8F22C clean */}
            {current.metrics.map((m, idx) => {
              const isSelected = idx === selectedMetricIdx;
              const fill = isSelected ? "#0099FF" : m.alert ? "#F87171" : "#B8F22C";
              return (
                <g key={m.id}>
                  {isSelected && (
                    <circle
                      cx={m.cx}
                      cy={m.cy}
                      r="17"
                      fill="rgba(0, 153, 255, 0.16)"
                      stroke="#0099FF"
                      strokeWidth="1.8"
                    />
                  )}
                  <circle
                    cx={m.cx}
                    cy={m.cy}
                    r={isSelected ? "6.5" : "5.2"}
                    fill={fill}
                    stroke="#0A0A0A"
                    strokeWidth="1.6"
                  />
                  <text
                    x={m.cx + 14}
                    y={m.cy + 4}
                    fill={isSelected ? "#0099FF" : "#F5F5F4"}
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {m.value} {m.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Bottom Lab Readout Strip: 3 unboxed large tabular-nums metrics + 1 concise coaching sentence */}
      <div
        className="px-5 py-5 border-t flex flex-col gap-4"
        style={{
          background: "var(--lab-surface)",
          borderColor: "var(--lab-border)",
        }}
      >
        <div
          className="flex flex-wrap items-baseline gap-x-10 gap-y-3"
          role="group"
          aria-label={t("Chọn thông số khớp để xem hướng dẫn", "Select a joint metric to inspect cue")}
        >
          {current.metrics.map((metric, idx) => {
            const isSelected = idx === selectedMetricIdx;
            return (
              <button
                key={metric.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedMetricIdx(idx);
                  if (!aiEnabled) setAiEnabled(true);
                }}
                style={{
                  minHeight: 40,
                  padding: "2px 0",
                  background: "transparent",
                  border: "none",
                  borderBottom: isSelected ? "2px solid #0099FF" : "2px solid transparent",
                  display: "inline-flex",
                  alignItems: "baseline",
                  gap: 8,
                  cursor: "pointer",
                  transition: "border-color var(--ease-ui), opacity var(--ease-ui)",
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: "clamp(24px, 3vw, 32px)",
                    fontWeight: 600,
                    letterSpacing: "-0.025em",
                    lineHeight: 1.05,
                    color: isSelected
                      ? "#0099FF"
                      : metric.alert
                        ? "#F87171"
                        : "var(--brand-volt)",
                  }}
                >
                  {metric.value}
                </span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: isSelected ? "var(--lab-ink)" : "#A1A1AA",
                  }}
                >
                  {metric.label}
                </span>
              </button>
            );
          })}
        </div>

        <p
          aria-live="polite"
          style={{
            margin: 0,
            fontSize: 15,
            lineHeight: 1.55,
            color: aiEnabled ? "var(--lab-ink)" : "#A1A1AA",
            maxWidth: 760,
          }}
        >
          {aiEnabled
            ? activeMetric.cue
            : t(
                "Bật phân tích AI hoặc bấm vào một thông số ở trên để hiện khung xương 2D và hướng dẫn chỉnh khớp.",
                "Turn AI Analysis on or click a metric above to inspect the 2D skeleton and joint correction cue."
              )}
        </p>
      </div>
    </div>
  );
}
