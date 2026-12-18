import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BiomechanicalHudOverlay,
  HUD_SEQUENCES,
} from "../../shared/components/BiomechanicalHudOverlay";
import { Button } from "../../shared/components/Button";
import { MuscleJointMap } from "../../shared/components/MuscleJointMap";
import { RepRhythmBar, type RepRhythmItem } from "../../shared/components/RepRhythmBar";
import { useLocale, type Locale } from "../../shared/i18n/LocaleContext";

export type LabExerciseId = "squat" | "bench" | "deadlift";

export interface LabMetric {
  label: string;
  value: string;
  sub: string;
  alert?: boolean;
}

export interface LabExercisePreset {
  id: LabExerciseId;
  name: string;
  category: string;
  angleNote: string;
  image: string;
  alt: string;
  jointAlert: string;
  metrics: [LabMetric, LabMetric, LabMetric];
  ruleTitle: string;
  standardRange: string;
  measuredValue: string;
  coachingCue: string;
  initialRep: number;
  reps: RepRhythmItem[];
}

export const LAB_EXERCISES: Record<LabExerciseId, LabExercisePreset> = {
  squat: {
    id: "squat",
    name: "Squat",
    category: "Thân dưới",
    angleNote: "Góc quay ngang hoặc chéo trước",
    image: "/images/hero-squat.png",
    alt: "Mô phỏng phân tích kỹ thuật Squat với điểm khớp AI",
    jointAlert: "Gối đổ vào trong · 88°",
    metrics: [
      { label: "Độ sâu hông", value: "88°", sub: "Đạt ngưỡng song song" },
      { label: "Lệch gối", value: "11°", sub: "Vượt ngưỡng an toàn", alert: true },
      { label: "Nhịp lên tạ", value: "3,1s", sub: "Kiểm soát ổn định" },
    ],
    ruleTitle: "Gối bị đổ vào trong ở pha đứng lên",
    standardRange: "≤ 8°",
    measuredValue: "11°",
    coachingCue:
      "Mở nhẹ mũi chân 10° và chủ động đẩy hai đầu gối hướng ra ngoài theo trục mũi chân trong nửa đầu pha đứng lên.",
    initialRep: 3,
    reps: [
      { rep: 1, durationSec: 2.6, status: "ok", note: "Độ sâu đạt ngưỡng, gối giữ thẳng trục mũi chân" },
      { rep: 2, durationSec: 2.7, status: "ok", note: "Nhịp hạ tạ đều, giữ lưng trung lập tốt" },
      { rep: 3, durationSec: 3.1, status: "warn", note: "Gối hơi đổ vào trong ở đáy nhịp" },
      { rep: 4, durationSec: 2.9, status: "ok", note: "Đã chỉnh trục gối ổn định trở lại" },
      { rep: 5, durationSec: 3.8, status: "slow", note: "Pha đứng lên chậm do mỏi đùi trước" },
    ],
  },
  bench: {
    id: "bench",
    name: "Bench Press",
    category: "Thân trên",
    angleNote: "Góc quay ngang thân người",
    image: "/images/bench-press.png",
    alt: "Mô phỏng phân tích kỹ thuật Bench Press với điểm khớp AI",
    jointAlert: "Khuỷu mở rộng · 78°",
    metrics: [
      { label: "Góc khuỷu tay", value: "78°", sub: "Mở quá rộng so với thân", alert: true },
      { label: "Độ sâu hạ tạ", value: "96%", sub: "Chạm sát ngực giữa" },
      { label: "Nhịp đẩy lên", value: "1,8s", sub: "Đều hai bên vai" },
    ],
    ruleTitle: "Khuỷu tay mở quá rộng, dễ tăng áp lực lên vai",
    standardRange: "45° – 65°",
    measuredValue: "78°",
    coachingCue:
      "Khép khuỷu tay về khoảng 55° so với thân người và giữ hai bả vai ép chặt xuống mặt ghế trong suốt pha hạ thanh đòn.",
    initialRep: 3,
    reps: [
      { rep: 1, durationSec: 1.7, status: "ok", note: "Góc khuỷu 56°, đường thanh đòn gọn và đều" },
      { rep: 2, durationSec: 1.8, status: "ok", note: "Ép bả vai ổn định suốt pha hạ tạ" },
      { rep: 3, durationSec: 2.0, status: "warn", note: "Khuỷu tay mở rộng 78° khi chạm ngực" },
      { rep: 4, durationSec: 1.9, status: "ok", note: "Khép khuỷu tốt hơn, đẩy lên cân hai vai" },
      { rep: 5, durationSec: 2.7, status: "slow", note: "Nhịp khóa khuỷu cuối chậm hơn 40%" },
    ],
  },
  deadlift: {
    id: "deadlift",
    name: "Deadlift",
    category: "Toàn thân",
    angleNote: "Góc quay ngang toàn thân",
    image: "/images/deadlift.png",
    alt: "Mô phỏng phân tích kỹ thuật Deadlift với điểm khớp AI",
    jointAlert: "Cong lưng dưới · 18°",
    metrics: [
      { label: "Độ cong lưng dưới", value: "18°", sub: "Cần giữ cột sống thẳng", alert: true },
      { label: "Góc hông khởi phát", value: "64°", sub: "Trong vùng tối ưu" },
      { label: "Nhịp khóa hông", value: "2,4s", sub: "Ổn định pha cuối" },
    ],
    ruleTitle: "Lưng dưới bị cong khi bắt đầu nhấc tạ",
    standardRange: "≤ 10°",
    measuredValue: "18°",
    coachingCue:
      "Hít sâu gồng chặt cơ bụng trước khi kéo, kéo vai về sau để khóa lưng thẳng rồi mới đạp mạnh gót chân xuống sàn.",
    initialRep: 3,
    reps: [
      { rep: 1, durationSec: 2.2, status: "ok", note: "Khóa lưng thẳng, thanh đòn sát ống chân" },
      { rep: 2, durationSec: 2.3, status: "ok", note: "Góc hông khởi phát 64°, kéo mượt" },
      { rep: 3, durationSec: 2.6, status: "warn", note: "Lưng dưới hơi cong 18° ngay khi rời sàn" },
      { rep: 4, durationSec: 2.4, status: "ok", note: "Gồng bụng chắc, khóa hông gọn ở đỉnh nhịp" },
      { rep: 5, durationSec: 3.3, status: "slow", note: "Hông nâng sớm hơn vai ở nhịp cuối" },
    ],
  },
};

const LAB_EXERCISES_EN: Record<LabExerciseId, LabExercisePreset> = {
  squat: {
    id: "squat",
    name: "Squat",
    category: "Lower body",
    angleNote: "Side or front-diagonal camera angle",
    image: "/images/hero-squat.png",
    alt: "Squat technique simulation with AI landmarks",
    jointAlert: "Knee valgus · 88°",
    metrics: [
      { label: "Hip depth", value: "88°", sub: "Reached parallel threshold" },
      { label: "Knee cave", value: "11°", sub: "Above safe threshold", alert: true },
      { label: "Ascent tempo", value: "3.1s", sub: "Controlled cadence" },
    ],
    ruleTitle: "Knees caving inward during ascent",
    standardRange: "≤ 8°",
    measuredValue: "11°",
    coachingCue:
      "Turn toes out 10° and actively drive both knees outward over your toes during the first half of the ascent.",
    initialRep: 3,
    reps: [
      { rep: 1, durationSec: 2.6, status: "ok", note: "Good depth, knees aligned with toes" },
      { rep: 2, durationSec: 2.7, status: "ok", note: "Controlled eccentric, neutral spine" },
      { rep: 3, durationSec: 3.1, status: "warn", note: "Mild inward knee drift at the bottom" },
      { rep: 4, durationSec: 2.9, status: "ok", note: "Knee tracking corrected on ascent" },
      { rep: 5, durationSec: 3.8, status: "slow", note: "Slower ascent due to quad fatigue" },
    ],
  },
  bench: {
    id: "bench",
    name: "Bench Press",
    category: "Upper body",
    angleNote: "Side torso angle",
    image: "/images/bench-press.png",
    alt: "Bench Press technique simulation with AI landmarks",
    jointAlert: "Flared elbows · 78°",
    metrics: [
      { label: "Elbow flare", value: "78°", sub: "Flared too wide vs torso", alert: true },
      { label: "Touch depth", value: "96%", sub: "Clean mid-chest touch" },
      { label: "Press tempo", value: "1.8s", sub: "Balanced shoulder drive" },
    ],
    ruleTitle: "Elbows flaring too wide, raising shoulder stress",
    standardRange: "45° – 65°",
    measuredValue: "78°",
    coachingCue:
      "Tuck elbows to ~55° relative to your torso and keep shoulder blades pinned down throughout the descent.",
    initialRep: 3,
    reps: [
      { rep: 1, durationSec: 1.7, status: "ok", note: "56° elbow tuck, crisp bar path" },
      { rep: 2, durationSec: 1.8, status: "ok", note: "Scapula stayed retracted throughout descent" },
      { rep: 3, durationSec: 2.0, status: "warn", note: "Elbows flared to 78° at chest touch" },
      { rep: 4, durationSec: 1.9, status: "ok", note: "Improved tuck, symmetrical press" },
      { rep: 5, durationSec: 2.7, status: "slow", note: "Final lockout 40% slower" },
    ],
  },
  deadlift: {
    id: "deadlift",
    name: "Deadlift",
    category: "Full body",
    angleNote: "Full-body side angle",
    image: "/images/deadlift.png",
    alt: "Deadlift technique simulation with AI landmarks",
    jointAlert: "Lumbar rounding · 18°",
    metrics: [
      { label: "Lower-back flexion", value: "18°", sub: "Keep spine neutral", alert: true },
      { label: "Start hip angle", value: "64°", sub: "Inside optimal range" },
      { label: "Lockout tempo", value: "2.4s", sub: "Smooth top finish" },
    ],
    ruleTitle: "Lower back rounding off the floor",
    standardRange: "≤ 10°",
    measuredValue: "18°",
    coachingCue:
      "Brace your core before pulling, pack your lats back to lock a flat spine, then push through your heels.",
    initialRep: 3,
    reps: [
      { rep: 1, durationSec: 2.2, status: "ok", note: "Neutral spine, bar close to shins" },
      { rep: 2, durationSec: 2.3, status: "ok", note: "64° hip hinge setup, smooth pull" },
      { rep: 3, durationSec: 2.6, status: "warn", note: "18° lower-back flex right off floor" },
      { rep: 4, durationSec: 2.4, status: "ok", note: "Tight brace, clean hip lockout" },
      { rep: 5, durationSec: 3.3, status: "slow", note: "Hips rose faster than shoulders on rep 5" },
    ],
  },
};

const LAB_EXERCISES_BY_LOCALE: Record<Locale, Record<LabExerciseId, LabExercisePreset>> = {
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
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(true);

  const exercises = LAB_EXERCISES_BY_LOCALE[locale];
  const current = exercises[activeId];
  const checkpoints = HUD_SEQUENCES[activeId];
  const activeCheckpoint = checkpoints[stepIdx] ?? checkpoints[0];

  useEffect(() => {
    setStepIdx(0);
  }, [activeId]);

  useEffect(() => {
    if (!playing || typeof window === "undefined") return;
    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % 3);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [activeId, playing]);

  return (
    <div className="gymai-sandbox" data-active-exercise={current.id}>
      <div className="gymai-sandbox__header">
        <div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--brand-orange)",
              marginBottom: 4,
            }}
          >
            {t("Xem thử phân tích", "Interactive preview")} · {current.category}
          </div>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            {t(
              "Chọn bài tập để xem từng điểm khớp chuyển động mượt mà và cách chỉnh form theo ngưỡng an toàn.",
              "Select an exercise to preview live joint checkpoints and safety-threshold form corrections."
            )}
          </div>
        </div>

        <div
          className="gymai-segmented"
          role="tablist"
          aria-label={t("Chọn bài tập mô phỏng", "Select sample exercise")}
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
                className={`gymai-segmented__btn ${
                  isActive ? "gymai-segmented__btn--active" : ""
                }`}
                onClick={() => setActiveId(id)}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="gymai-sandbox__grid" role="tabpanel" aria-label={t(`Phân tích ${current.name}`, `${current.name} analysis`)}>
        {/* Left Studio Motion Column: Clean Image + Dock Below (Zero Overlap!) */}
        <div className="gymai-studio-stage">
          <div className="gymai-sandbox__viewport gymai-studio-stage__viewport gymai-photo-dark-surface beam beam-slow">
            <img
              src={current.image}
              alt={current.alt}
              className="gymai-sandbox__img"
            />
            <div className="gymai-sandbox__scrim" aria-hidden="true" />
            <BiomechanicalHudOverlay
              preset={activeId}
              activeStep={stepIdx}
              playing={playing}
              hideStepPill
            />
          </div>

          {/* Studio Motion Control Dock (Sits cleanly BELOW image — never overlaps photo) */}
          <div className="gymai-studio-dock">
            <div className="gymai-studio-dock__top">
              <div className="gymai-studio-dock__meta">
                <span className="gymai-studio-dock__badge">{t("Mô phỏng minh họa", "Interactive demo")}</span>
                <span className="gymai-studio-dock__alert tabular-nums">
                  <span className="gymai-pulse-dot" aria-hidden="true" />
                  <span>{current.jointAlert}</span>
                </span>
              </div>
              <button
                type="button"
                className="gymai-studio-dock__play"
                onClick={() => setPlaying((prev) => !prev)}
                aria-pressed={playing}
              >
                {playing ? t("⏸ Tạm dừng", "⏸ Pause") : t("▶ Chạy tiếp", "▶ Resume")}
              </button>
            </div>

            {/* 3 Interactive Joint Step Tabs */}
            <div className="gymai-studio-dock__steps" role="group" aria-label={t("Chọn điểm khớp phân tích", "Select joint checkpoint")}>
              {checkpoints.map((cp, idx) => {
                const isActive = idx === stepIdx;
                return (
                  <button
                    key={cp.shortName}
                    type="button"
                    className={`gymai-studio-step ${isActive ? "gymai-studio-step--active" : ""}`}
                    aria-pressed={isActive}
                    onClick={() => {
                      setStepIdx(idx);
                      setPlaying(false);
                    }}
                  >
                    <span className="gymai-studio-step__idx tabular-nums">0{idx + 1}</span>
                    <span className="gymai-studio-step__name">{cp.shortName}</span>
                    <span className="gymai-studio-step__val tabular-nums">{cp.angleText}</span>
                  </button>
                );
              })}
            </div>

            {/* Live Dynamic Angle Gauge */}
            <div className="gymai-studio-gauge">
              <div className="gymai-studio-gauge__head">
                <span>{activeCheckpoint.stepLabel}</span>
                <span className="tabular-nums">
                  {activeCheckpoint.status === "warn"
                    ? t("Cần chỉnh nhẹ", "Minor adjustment")
                    : t("Trong ngưỡng chuẩn", "Within target")}
                </span>
              </div>
              <div className="gymai-studio-gauge__track" aria-hidden="true">
                <div
                  className={`gymai-studio-gauge__fill ${
                    activeCheckpoint.status === "warn"
                      ? "gymai-studio-gauge__fill--warn"
                      : "gymai-studio-gauge__fill--ok"
                  }`}
                  style={{ width: `${activeCheckpoint.gaugePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Telemetry Readout Panel */}
        <div className="gymai-sandbox__readout">
          <div className="gymai-sandbox__metrics">
            {current.metrics.map((metric) => (
              <div
                key={metric.label}
                className={`gymai-sandbox__metric ${
                  metric.alert ? "gymai-sandbox__metric--warn" : ""
                }`}
              >
                <span className="gymai-sandbox__metric-label">{metric.label}</span>
                <span className="gymai-sandbox__metric-val tabular-nums">{metric.value}</span>
                <span className="gymai-sandbox__metric-sub">{metric.sub}</span>
              </div>
            ))}
          </div>

          <div className="gymai-sandbox__rule">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--status-info)",
                }}
              >
                {t("Kết quả kiểm tra", "Inspection result")}
              </span>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {current.angleNote}
              </span>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
              {current.ruleTitle}
            </div>
            <div className="gymai-sandbox__rule-row">
              <div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>
                  {t("Ngưỡng chuẩn", "Target range")}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--status-success)" }}>
                  {current.standardRange}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>
                  {t("Đo được", "Measured")}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--brand-orange)" }}>
                  {current.measuredValue}
                </div>
              </div>
            </div>
          </div>

          <div className="gymai-sandbox__cue">
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--brand-orange-light)",
              }}
            >
              {t("Gợi ý chỉnh kỹ thuật", "Coaching cue")}
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                lineHeight: 1.6,
                color: "var(--text-primary)",
              }}
            >
              {current.coachingCue}
            </p>
          </div>

          <div className="gymai-sandbox__footer">
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {t(
                "Xử lý 33 điểm khớp trực tiếp trên trình duyệt — video không rời khỏi máy.",
                "Processes 33 landmarks locally in browser — video never leaves your device."
              )}
            </span>
            <Link to="/register">
              <Button variant="primary" size="md">
                {t("Phân tích bài tập của bạn →", "Analyze your lift →")}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Fitbod Muscle & Joint Map + Tonal Rep-by-Rep Rhythm Strip */}
      <div className="gymai-sandbox__insights">
        <MuscleJointMap focus={activeId} />
        <RepRhythmBar key={activeId} reps={current.reps} initialRep={current.initialRep} />
      </div>
    </div>
  );
}
