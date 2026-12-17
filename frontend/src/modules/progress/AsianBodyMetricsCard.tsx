import { useEffect, useMemo, useState } from "react";
import { calculateAsianBmi, estimateDeurenbergBodyFat } from "./gymflowMetrics";

interface AsianBodyMetricsCardProps {
  weightKg?: number | null;
  heightCm?: number | null;
  dateOfBirth?: string | null;
  gender?: string | null;
}

const SEGMENTS = [
  { label: "Thiếu cân (<18.5)", widthPct: 24, color: "#0284c7" },
  { label: "Bình thường (18.5–22.9)", widthPct: 28, color: "#0f766e" },
  { label: "Thừa cân (23–24.9)", widthPct: 18, color: "#d97706" },
  { label: "Béo phì (≥25)", widthPct: 30, color: "#dc2626" },
];

export function AsianBodyMetricsCard({
  weightKg = null,
  heightCm = null,
  dateOfBirth = null,
  gender = null,
}: AsianBodyMetricsCardProps) {
  const [localWeight, setLocalWeight] = useState<string>(weightKg != null ? String(weightKg) : "");
  const [localHeight, setLocalHeight] = useState<string>(heightCm != null ? String(heightCm) : "");
  const [localAge, setLocalAge] = useState<string>("24");
  const [localGender, setLocalGender] = useState<"MALE" | "FEMALE" | "OTHER">(
    gender === "FEMALE" || gender === "OTHER" ? gender : "MALE"
  );

  // Pull values automatically if user switches to "Thể trạng & Mục tiêu" tab inputs
  useEffect(() => {
    const syncFromForm = () => {
      const inputs = Array.from(document.querySelectorAll<HTMLInputElement>("input"));
      for (const inp of inputs) {
        const labelText = (inp.closest("label, div")?.textContent ?? "").toLowerCase();
        const val = inp.value.trim();
        if (!val) continue;
        if (labelText.includes("cân nặng") && !Number.isNaN(Number(val))) {
          setLocalWeight(val);
        } else if (labelText.includes("chiều cao") && !Number.isNaN(Number(val))) {
          setLocalHeight(val);
        }
      }
    };
    syncFromForm();
    const timer = window.setInterval(syncFromForm, 1200);
    return () => window.clearInterval(timer);
  }, []);

  const parsedW = useMemo(() => {
    const n = Number(localWeight);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [localWeight]);

  const parsedH = useMemo(() => {
    const n = Number(localHeight);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [localHeight]);

  const derivedDob = useMemo(() => {
    if (dateOfBirth) return dateOfBirth;
    const age = Number(localAge);
    if (!Number.isFinite(age) || age < 18 || age > 100) return null;
    const d = new Date();
    d.setFullYear(d.getFullYear() - age);
    return d.toISOString().slice(0, 10);
  }, [dateOfBirth, localAge]);

  const bmiResult = useMemo(() => calculateAsianBmi(parsedW, parsedH), [parsedW, parsedH]);
  const bodyFatEst = useMemo(
    () => estimateDeurenbergBodyFat(bmiResult?.bmi ?? null, derivedDob, localGender),
    [bmiResult?.bmi, derivedDob, localGender]
  );

  const markerPct = bmiResult
    ? Math.max(2, Math.min(98, ((bmiResult.bmi - 14) / (36 - 14)) * 100))
    : null;

  return (
    <section
      className="gymai-card gf-bmi-banner"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            Chỉ số BMI chuẩn Châu Á & Ước tính mỡ cơ thể
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--gf-muted)" }}>
            Ngưỡng phân loại người châu Á (WHO IDI & WPRO) và ước tính % mỡ theo công thức Deurenberg.
          </p>
        </div>
        {bmiResult && (
          <span
            className="gymai-chip"
            style={{
              fontWeight: 600,
              background: "var(--gf-accent-soft)",
              color: "var(--gf-accent)",
              borderColor: "var(--gf-accent-border)",
            }}
          >
            BMI {bmiResult.bmi} · {bmiResult.category}
          </span>
        )}
      </div>

      <div className="gf-inline-grid">
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>Chiều cao (cm)</span>
          <input
            className="input"
            type="number"
            placeholder="VD: 170"
            value={localHeight}
            onChange={(e) => setLocalHeight(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>Cân nặng (kg)</span>
          <input
            className="input"
            type="number"
            placeholder="VD: 65"
            value={localWeight}
            onChange={(e) => setLocalWeight(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>Tuổi (≥ 18)</span>
          <input
            className="input"
            type="number"
            placeholder="VD: 24"
            value={localAge}
            onChange={(e) => setLocalAge(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>Giới tính</span>
          <select
            className="select"
            value={localGender}
            onChange={(e) => setLocalGender(e.target.value as "MALE" | "FEMALE" | "OTHER")}
          >
            <option value="MALE">Nam</option>
            <option value="FEMALE">Nữ</option>
            <option value="OTHER">Khác</option>
          </select>
        </label>
      </div>

      {!bmiResult ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--gf-muted)" }}>
          Nhập chiều cao (cm) và cân nặng (kg) ở trên hoặc trong tab Thể trạng & Mục tiêu để tính ngay.
        </p>
      ) : (
        <>
          <div className="gf-inline-grid">
            <div className="gf-stat-box">
              <div style={{ fontSize: 12, color: "var(--gf-muted)" }}>BMI chuẩn Châu Á</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                {bmiResult.bmi}
              </div>
              <div style={{ fontSize: 12, color: "var(--gf-accent)", fontWeight: 500, marginTop: 2 }}>
                {bmiResult.category} ({bmiResult.categoryEn})
              </div>
            </div>

            <div className="gf-stat-box">
              <div style={{ fontSize: 12, color: "var(--gf-muted)" }}>% mỡ ước tính (Deurenberg)</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                {bodyFatEst != null ? `~${bodyFatEst}%` : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--gf-muted)", marginTop: 2 }}>
                {bodyFatEst != null
                  ? "1.2×BMI + 0.23×tuổi − 10.8×giới − 5.4"
                  : "Áp dụng cho người ≥ 18 tuổi, giới tính Nam/Nữ"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ position: "relative", display: "flex", height: 8, borderRadius: 4, overflow: "hidden" }}>
              {SEGMENTS.map((seg) => (
                <div
                  key={seg.label}
                  style={{ width: `${seg.widthPct}%`, background: seg.color, opacity: 0.88 }}
                />
              ))}
            </div>
            {markerPct != null && (
              <div style={{ position: "relative", height: 10 }}>
                <span
                  style={{
                    position: "absolute",
                    left: `${markerPct}%`,
                    transform: "translateX(-50%)",
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "var(--gf-accent)",
                    display: "inline-block",
                  }}
                />
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: 12, color: "var(--gf-muted)" }}>
              {SEGMENTS.map((seg) => (
                <span key={seg.label}>{seg.label}</span>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
