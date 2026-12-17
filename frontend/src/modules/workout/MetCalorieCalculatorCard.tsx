import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  estimateMetCalories,
  type MetActivityCategory,
  type MetIntensityLevel,
} from "../progress/gymflowMetrics";

const CATEGORIES: Array<{ key: MetActivityCategory; vi: string; en: string }> = [
  { key: "RESISTANCE", vi: "Tập tạ / kháng lực", en: "Resistance / Strength" },
  { key: "CARDIO", vi: "Cardio tổng hợp", en: "General Cardio" },
  { key: "RUNNING", vi: "Chạy bộ", en: "Running" },
  { key: "WALKING", vi: "Đi bộ nhanh / dốc", en: "Walking / Incline" },
  { key: "CYCLING", vi: "Đạp xe", en: "Cycling" },
  { key: "JUMP_ROPE", vi: "Nhảy dây", en: "Jump Rope" },
  { key: "HIIT", vi: "HIIT", en: "HIIT" },
];

const INTENSITIES: Array<{ key: MetIntensityLevel; vi: string; en: string }> = [
  { key: "LIGHT", vi: "Nhẹ", en: "Light" },
  { key: "MODERATE", vi: "Vừa phải", en: "Moderate" },
  { key: "VIGOROUS", vi: "Cao", en: "Vigorous" },
];

export function MetCalorieCalculatorCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [weightKg, setWeightKg] = useState<string>("65");
  const [minutes, setMinutes] = useState<string>("45");
  const [category, setCategory] = useState<MetActivityCategory>("RESISTANCE");
  const [intensity, setIntensity] = useState<MetIntensityLevel>("MODERATE");

  const kcal = useMemo(() => {
    const w = Number(weightKg);
    const m = Number(minutes);
    return estimateMetCalories({
      weightKg: Number.isFinite(w) && w > 0 ? w : null,
      activeMinutes: Number.isFinite(m) && m > 0 ? m : 0,
      category,
      intensity,
    });
  }, [weightKg, minutes, category, intensity]);

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Session Calorie Estimator (MET)" : "Ước tính calo tiêu hao theo chuẩn MET"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Calculated from weight, active duration, exercise group, and intensity."
              : "Tính theo cân nặng, thời lượng tập thực tế, nhóm vận động và mức cường độ."}
          </p>
        </div>
        <span className="gymai-chip tabular-nums" style={{ fontWeight: 600 }}>
          {kcal != null ? `~${kcal} kcal` : "—"}
        </span>
      </div>

      <div className="gf-inline-grid">
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Weight (kg)" : "Cân nặng (kg)"}</span>
          <input
            className="input"
            type="number"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Active minutes" : "Phút vận động thực tế"}</span>
          <input
            className="input"
            type="number"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Activity type" : "Loại hình tập"}</span>
          <select
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value as MetActivityCategory)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {isEn ? c.en : c.vi}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Intensity" : "Cường độ"}</span>
          <select
            className="select"
            value={intensity}
            onChange={(e) => setIntensity(e.target.value as MetIntensityLevel)}
          >
            {INTENSITIES.map((i) => (
              <option key={i.key} value={i.key}>
                {isEn ? i.en : i.vi}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
