import { useState } from "react";
import { Link } from "react-router-dom";
import { Big3SymmetryRadar } from "../../shared/components/Big3SymmetryRadar";
import { Button } from "../../shared/components/Button";
import { ShareCardModal } from "./ShareCardModal";

export type StrengthExerciseId = "squat" | "bench" | "deadlift";

const EXERCISES: Array<{ id: StrengthExerciseId; label: string; tip: string }> = [
  {
    id: "squat",
    label: "Squat",
    tip: "Dùng mức 65% để luyện độ sâu hông và giữ gối thẳng trục mũi chân.",
  },
  {
    id: "bench",
    label: "Bench Press",
    tip: "Dùng mức 75% để ổn định góc khuỷu tay 55° và kiểm soát nhịp hạ tạ.",
  },
  {
    id: "deadlift",
    label: "Deadlift",
    tip: "Dùng mức 85% cho các hiệp nặng ngắn 3–5 lần, luôn giữ lưng dưới thẳng.",
  },
];

const TRAINING_ZONES = [
  {
    label: "Khởi động · 50%",
    pct: 0.5,
    reps: "12–15 lần",
    detail: "12–15 lần/hiệp · Làm nóng khớp & kích hoạt cơ",
    tone: "warmup",
  },
  {
    label: "Sửa kỹ thuật · 65%",
    pct: 0.65,
    reps: "10–12 lần",
    detail: "10–12 lần/hiệp · Chuẩn hóa form an toàn",
    tone: "form",
  },
  {
    label: "Tăng cơ · 75%",
    pct: 0.75,
    reps: "8–10 lần",
    detail: "8–10 lần/hiệp · Phát triển cơ bắp tối ưu",
    tone: "hypertrophy",
  },
  {
    label: "Sức mạnh · 85%",
    pct: 0.85,
    reps: "3–5 lần",
    detail: "3–5 lần/hiệp · Tăng lực tối đa",
    tone: "strength",
  },
];

const BEGINNER_SETS = [
  { set: "Hiệp 1 · Khởi động", pct: 0.5, reps: "12 lần", rest: "Nghỉ 60s" },
  { set: "Hiệp 2 · Hiệp chính", pct: 0.7, reps: "8 lần", rest: "Nghỉ 90s" },
  { set: "Hiệp 3 · Kiểm soát", pct: 0.75, reps: "6 lần", rest: "Nghỉ 120s" },
] as const;

export function calculateEpley1RM(weight: number, reps: number): number {
  const raw = reps <= 1 ? weight : weight * (1 + reps / 30);
  return Math.round(raw * 10) / 10;
}

export function formatViKg(value: number, locale: "vi" | "en" = "vi"): string {
  const rounded = Math.round(value * 10) / 10;
  const formatted = Number.isInteger(rounded)
    ? String(rounded)
    : locale === "en"
      ? rounded.toFixed(1)
      : rounded.toFixed(1).replace(".", ",");
  return `${formatted} kg`;
}

function roundToPlateStep(kg: number): number {
  return Math.max(20, Math.round(kg / 2.5) * 2.5);
}

export function StrengthCalculator() {
  const [exercise, setExercise] = useState<StrengthExerciseId>("squat");
  const [weight, setWeight] = useState<number>(80);
  const [reps, setReps] = useState<number>(5);
  const [shareOpen, setShareOpen] = useState<boolean>(false);

  const estimated1RM = calculateEpley1RM(weight, reps);
  const activeExercise = EXERCISES.find((item) => item.id === exercise) ?? EXERCISES[0];

  const squat1RM = exercise === "squat" ? estimated1RM : 100;
  const bench1RM = exercise === "bench" ? estimated1RM : 75;
  const deadlift1RM = exercise === "deadlift" ? estimated1RM : 125;

  return (
    <div className="gymai-calc" data-calc-exercise={exercise}>
      <div className="gymai-calc__header">
        <div>
          <div className="gymai-calc__eyebrow">Công cụ tính nhanh miễn phí</div>
          <h2 className="gymai-calc__title">Ước tính mức tạ tối đa (1RM)</h2>
          <p className="gymai-calc__sub">
            1RM là mức tạ tối đa bạn có thể nâng chuẩn kỹ thuật trong 1 lần duy nhất — cơ sở để
            chọn mức tạ an toàn cho từng mục tiêu.
          </p>
        </div>

        <div
          className="gymai-segmented"
          role="tablist"
          aria-label="Chọn bài tập tính mức tạ tối đa"
        >
          {EXERCISES.map((item) => {
            const isActive = item.id === exercise;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`gymai-segmented__btn ${
                  isActive ? "gymai-segmented__btn--active" : ""
                }`}
                onClick={() => setExercise(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="gymai-calc__grid">
        {/* Left: Sliders + Radar */}
        <div className="gymai-calc__controls">
          <div className="gymai-calc__slider-group">
            <div className="gymai-calc__slider-head">
              <label htmlFor="gymai-calc-weight" className="gymai-calc__label">
                Mức tạ đang tập (kg)
              </label>
              <span className="gymai-calc__slider-val tabular-nums">{formatViKg(weight)}</span>
            </div>
            <input
              id="gymai-calc-weight"
              type="range"
              className="gymai-range"
              min={20}
              max={240}
              step={2.5}
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
            />
            <div className="gymai-calc__ticks tabular-nums" aria-hidden="true">
              <span>20 kg</span>
              <span>130 kg</span>
              <span>240 kg</span>
            </div>
          </div>

          <div className="gymai-calc__slider-group">
            <div className="gymai-calc__slider-head">
              <label htmlFor="gymai-calc-reps" className="gymai-calc__label">
                Số lần lặp thực hiện được
              </label>
              <span className="gymai-calc__slider-val tabular-nums">{reps} lần</span>
            </div>
            <input
              id="gymai-calc-reps"
              type="range"
              className="gymai-range"
              min={1}
              max={15}
              step={1}
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
            />
            <div className="gymai-calc__ticks tabular-nums" aria-hidden="true">
              <span>1 lần</span>
              <span>8 lần</span>
              <span>15 lần</span>
            </div>
          </div>

          <p className="gymai-calc__tip">{activeExercise.tip}</p>

          <Big3SymmetryRadar
            squat1RM={squat1RM}
            bench1RM={bench1RM}
            deadlift1RM={deadlift1RM}
            activeExercise={exercise}
          />
        </div>

        {/* Right: Result + 4 Training Zones + 3-Set Beginner Plan */}
        <div className="gymai-calc__result">
          <div className="gymai-calc__summary">
            <div className="gymai-calc__summary-eyebrow">
              Mức tối đa ước tính · {activeExercise.label}
            </div>
            <div className="gymai-calc__summary-value tabular-nums">
              {formatViKg(estimated1RM)}
            </div>
            <div className="gymai-calc__summary-formula tabular-nums">
              {formatViKg(weight)} × {reps} lần → {formatViKg(estimated1RM)}
            </div>
          </div>

          <div className="gymai-calc__zones gymai-calc__zones--four">
            {TRAINING_ZONES.map((zone) => {
              const targetWeight = Math.round(estimated1RM * zone.pct * 10) / 10;
              return (
                <div key={zone.label} className="gymai-calc__zone-card">
                  <div className="gymai-calc__zone-top">
                    <span className="gymai-calc__zone-label">{zone.label}</span>
                    <span className="gymai-calc__zone-reps tabular-nums">{zone.reps}</span>
                  </div>
                  <div className="gymai-calc__zone-val tabular-nums">
                    {formatViKg(targetWeight)}
                  </div>
                  <div className="gymai-calc__zone-bar" aria-hidden="true">
                    <span
                      className={`gymai-calc__zone-bar-fill gymai-calc__zone-bar-fill--${zone.tone}`}
                      style={{ width: `${Math.round(zone.pct * 100)}%` }}
                    />
                  </div>
                  <div className="gymai-calc__zone-detail">{zone.detail}</div>
                </div>
              );
            })}
          </div>

          {/* Tonal / Apple Fitness style 3-Set Suggested Session */}
          <div className="gymai-calc-plan">
            <div className="gymai-calc-plan__head">
              <span className="gymai-calc-plan__title">
                Gợi ý 3 hiệp tập thật · {activeExercise.label}
              </span>
              <span className="gymai-calc-plan__sub">Làm tròn theo mức bánh tạ 2,5 kg</span>
            </div>
            <div className="gymai-calc-plan__grid">
              {BEGINNER_SETS.map((item) => {
                const kg = roundToPlateStep(estimated1RM * item.pct);
                return (
                  <div key={item.set} className="gymai-calc-plan__card">
                    <div className="gymai-calc-plan__set">{item.set}</div>
                    <div className="gymai-calc-plan__kg tabular-nums">{formatViKg(kg)}</div>
                    <div className="gymai-calc-plan__meta tabular-nums">
                      {item.reps} · {item.rest}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="gymai-calc__footer">
            <span className="gymai-calc__formula-note">
              Tính theo công thức Epley chuẩn thể lực — lưu lại để theo dõi biểu đồ tiến bộ mỗi tuần.
            </span>
            <div className="gymai-calc__footer-actions">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setShareOpen(true)}
              >
                Tạo thẻ thành tích
              </Button>
              <Link to="/register">
                <Button variant="primary" size="md">
                  Lưu chỉ số này miễn phí →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        exerciseLabel={activeExercise.label}
        weightKg={weight}
        reps={reps}
        estimated1RM={estimated1RM}
      />
    </div>
  );
}
