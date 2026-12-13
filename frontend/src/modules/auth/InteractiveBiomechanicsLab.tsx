import { useState } from "react";
import { Link } from "react-router-dom";
import { BiomechanicalHudOverlay } from "../../shared/components/BiomechanicalHudOverlay";
import { Button } from "../../shared/components/Button";
import { MuscleJointMap } from "../../shared/components/MuscleJointMap";
import { RepRhythmBar, type RepRhythmItem } from "../../shared/components/RepRhythmBar";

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

const EXERCISE_ORDER: LabExerciseId[] = ["squat", "bench", "deadlift"];

export interface InteractiveBiomechanicsLabProps {
  initialExercise?: LabExerciseId;
}

export function InteractiveBiomechanicsLab({
  initialExercise = "squat",
}: InteractiveBiomechanicsLabProps) {
  const [activeId, setActiveId] = useState<LabExerciseId>(initialExercise);
  const current = LAB_EXERCISES[activeId];

  return (
    <div className="gymai-sandbox" data-active-exercise={current.id}>
      <div className="gymai-sandbox__header">
        <div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--brand-orange)",
              marginBottom: 4,
            }}
          >
            Xem thử phân tích · {current.category}
          </div>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            Chọn bài tập để xem cách GymAI chấm lỗi từng nhịp và đưa ra chỉ dẫn dễ áp dụng.
          </div>
        </div>

        <div
          className="gymai-segmented"
          role="tablist"
          aria-label="Chọn bài tập mô phỏng"
        >
          {EXERCISE_ORDER.map((id) => {
            const preset = LAB_EXERCISES[id];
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

      <div className="gymai-sandbox__grid" role="tabpanel" aria-label={`Phân tích ${current.name}`}>
        {/* Left Viewport — Dark Photo Surface with Pulsing Flame Orange Joint Alert */}
        <div className="gymai-sandbox__viewport gymai-photo-dark-surface beam beam-slow">
          <img
            src={current.image}
            alt={current.alt}
            className="gymai-sandbox__img"
          />
          <div className="gymai-sandbox__scrim" aria-hidden="true" />
          <BiomechanicalHudOverlay preset={activeId} />

          <span className="gymai-sandbox__demo-badge">
            Mô phỏng minh họa
          </span>

          <div className="gymai-sandbox__alert-pill">
            <span className="gymai-pulse-dot" aria-hidden="true" />
            <span>{current.jointAlert}</span>
          </div>
        </div>

        {/* Right Telemetry Readout Panel */}
        <div className="gymai-sandbox__readout">
          {/* 3 Biomechanical Metrics */}
          <div className="gymai-sandbox__metrics">
            {current.metrics.map((metric) => (
              <div
                key={metric.label}
                className={`gymai-sandbox__metric ${
                  metric.alert ? "gymai-sandbox__metric--warn" : ""
                }`}
              >
                <span className="gymai-sandbox__metric-label">{metric.label}</span>
                <span className="gymai-sandbox__metric-val">{metric.value}</span>
                <span className="gymai-sandbox__metric-sub">{metric.sub}</span>
              </div>
            ))}
          </div>

          {/* Rule Comparison Box */}
          <div className="gymai-sandbox__rule">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--status-info)",
                }}
              >
                Kết quả kiểm tra
              </span>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {current.angleNote}
              </span>
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>
              {current.ruleTitle}
            </div>
            <div className="gymai-sandbox__rule-row">
              <div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>
                  Ngưỡng chuẩn
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--status-success)" }}>
                  {current.standardRange}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>
                  Đo được
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--brand-orange)" }}>
                  {current.measuredValue}
                </div>
              </div>
            </div>
          </div>

          {/* Vietnamese AI Coaching Cue */}
          <div className="gymai-sandbox__cue">
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--brand-orange-light)",
              }}
            >
              Gợi ý chỉnh kỹ thuật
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

          {/* Direct CTA */}
          <div className="gymai-sandbox__footer">
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Xử lý 33 điểm khớp trực tiếp trên trình duyệt — video không rời khỏi máy.
            </span>
            <Link to="/register">
              <Button variant="primary" size="md">
                Phân tích bài tập của bạn →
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
