import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { computeAverageRpe, computeSetVolumeKg } from "./trainerWorkflowHelpers";

const QUICK_CUES = [
  { vi: "Giữ cột sống trung tính, kiểm soát nhịp hạ 3 giây", en: "Keep neutral spine and control 3s eccentric" },
  { vi: "Gối mở theo hướng mũi chân, không đổ vào trong", en: "Track knees over toes without valgus collapse" },
  { vi: "Khóa bả vai trước khi đẩy hoặc kéo, thở đều từng rep", en: "Pack shoulder blades before press/row; steady breathing" },
];

export function TrainerWorkspaceEnhancer() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [weight, setWeight] = useState("70");
  const [reps, setReps] = useState("8");
  const [rpe, setRpe] = useState("7.5");
  const [cueIndex, setCueIndex] = useState(0);

  const stats = useMemo(() => {
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    const e = Number(rpe) || undefined;
    const sample = [{ weightKg: w, reps: r, rpe: e }];
    return {
      volume: computeSetVolumeKg(sample),
      avgRpe: computeAverageRpe(sample),
    };
  }, [weight, reps, rpe]);

  const activeCue = QUICK_CUES[cueIndex] ?? QUICK_CUES[0]!;

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Coach Session Load & Feedback Cue Tool" : "Công cụ nhanh tải hiệp & gợi ý phản hồi HLV"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Calculate set volume, inspect RPE, and pick standard technical cues."
              : "Tính nhanh khối lượng hiệp, kiểm tra RPE và chọn câu phản hồi kỹ thuật chuẩn."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {QUICK_CUES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`gf-pill-btn ${cueIndex === idx ? "is-selected" : ""}`}
              onClick={() => setCueIndex(idx)}
            >
              {isEn ? `Cue #${idx + 1}` : `Mẫu #${idx + 1}`}
            </button>
          ))}
        </div>
      </div>

      <div className="gf-role-metrics">
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Load (kg)" : "Mức tạ (kg)"}</span>
          <input className="input" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Reps" : "Số lần (reps)"}</span>
          <input className="input" type="number" value={reps} onChange={(e) => setReps(e.target.value)} />
        </label>
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">RPE</span>
          <input className="input" type="number" step="0.5" value={rpe} onChange={(e) => setRpe(e.target.value)} />
        </label>
        <div className="gf-role-metric">
          <div className="gf-role-metric__label">{isEn ? "Set Volume / Avg RPE" : "Khối lượng / RPE TB"}</div>
          <div className="gf-role-metric__val tabular-nums">
            {stats.volume} kg · {stats.avgRpe ?? "—"}
          </div>
        </div>
      </div>

      <div style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid var(--border-subtle)", fontSize: 13, color: "var(--text-secondary)" }}>
        <strong style={{ fontWeight: 600, color: "var(--text-primary)" }}>
          {isEn ? "Technical cue: " : "Gợi ý phản hồi: "}
        </strong>
        {isEn ? activeCue.en : activeCue.vi}
      </div>
    </section>
  );
}
