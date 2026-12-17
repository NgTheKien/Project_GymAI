import { useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { calculateAsianBmi, estimateDeurenbergBodyFat } from "./gymflowMetrics";

interface AsianBodyMetricsCardProps {
  weightKg?: number | null;
  heightCm?: number | null;
  dateOfBirth?: string | null;
  gender?: string | null;
}

export function AsianBodyMetricsCard({
  weightKg = null,
  heightCm = null,
  dateOfBirth = null,
  gender = null,
}: AsianBodyMetricsCardProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [localWeight, setLocalWeight] = useState<string>(weightKg != null ? String(weightKg) : "");
  const [localHeight, setLocalHeight] = useState<string>(heightCm != null ? String(heightCm) : "");
  const [localAge, setLocalAge] = useState<string>("24");
  const [localGender, setLocalGender] = useState<"MALE" | "FEMALE" | "OTHER">(
    gender === "FEMALE" || gender === "OTHER" ? gender : "MALE"
  );

  useEffect(() => {
    const syncFromForm = () => {
      const inputs = Array.from(document.querySelectorAll<HTMLInputElement>("input"));
      for (const inp of inputs) {
        const labelText = (inp.closest("label, div")?.textContent ?? "").toLowerCase();
        const val = inp.value.trim();
        if (!val) continue;
        if ((labelText.includes("cân nặng") || labelText.includes("weight")) && !Number.isNaN(Number(val))) {
          setLocalWeight(val);
        } else if ((labelText.includes("chiều cao") || labelText.includes("height")) && !Number.isNaN(Number(val))) {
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

  const segments = useMemo(
    () => [
      { label: isEn ? "Underweight (<18.5)" : "Thiếu cân (<18.5)", widthPct: 24, color: "#0284c7" },
      { label: isEn ? "Normal (18.5–22.9)" : "Bình thường (18.5–22.9)", widthPct: 28, color: "#0f766e" },
      { label: isEn ? "Overweight (23–24.9)" : "Thừa cân (23–24.9)", widthPct: 18, color: "#d97706" },
      { label: isEn ? "Obese (≥25)" : "Béo phì (≥25)", widthPct: 30, color: "#dc2626" },
    ],
    [isEn]
  );

  const markerPct = bmiResult
    ? Math.max(2, Math.min(98, ((bmiResult.bmi - 14) / (36 - 14)) * 100))
    : null;

  const bmiLabel = bmiResult ? (isEn ? bmiResult.categoryEn : bmiResult.category) : "";

  return (
    <section
      className="gymai-card gf-bmi-banner"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn
              ? "Asian BMI & Estimated Body Fat"
              : "Chỉ số BMI chuẩn Châu Á & Ước tính mỡ cơ thể"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--gf-muted)" }}>
            {isEn
              ? "Classified by Asian thresholds (WHO IDI & WPRO) with Deurenberg body fat formula."
              : "Ngưỡng phân loại người châu Á (WHO IDI & WPRO) và ước tính % mỡ theo công thức Deurenberg."}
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
            BMI {bmiResult.bmi} · {bmiLabel}
          </span>
        )}
      </div>

      <div className="gf-inline-grid">
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>{isEn ? "Height (cm)" : "Chiều cao (cm)"}</span>
          <input
            className="input"
            type="number"
            placeholder="170"
            value={localHeight}
            onChange={(e) => setLocalHeight(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>{isEn ? "Weight (kg)" : "Cân nặng (kg)"}</span>
          <input
            className="input"
            type="number"
            placeholder="65"
            value={localWeight}
            onChange={(e) => setLocalWeight(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>{isEn ? "Age (≥ 18)" : "Tuổi (≥ 18)"}</span>
          <input
            className="input"
            type="number"
            placeholder="24"
            value={localAge}
            onChange={(e) => setLocalAge(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--gf-muted)" }}>
          <span>{isEn ? "Gender" : "Giới tính"}</span>
          <select
            className="select"
            value={localGender}
            onChange={(e) => setLocalGender(e.target.value as "MALE" | "FEMALE" | "OTHER")}
          >
            <option value="MALE">{isEn ? "Male" : "Nam"}</option>
            <option value="FEMALE">{isEn ? "Female" : "Nữ"}</option>
            <option value="OTHER">{isEn ? "Other" : "Khác"}</option>
          </select>
        </label>
      </div>

      {!bmiResult ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--gf-muted)" }}>
          {isEn
            ? "Enter height (cm) and weight (kg) above or in the Body & Goals tab to calculate."
            : "Nhập chiều cao (cm) và cân nặng (kg) ở trên hoặc trong tab Thể trạng & Mục tiêu để tính ngay."}
        </p>
      ) : (
        <>
          <div className="gf-inline-grid">
            <div className="gf-stat-box">
              <div style={{ fontSize: 12, color: "var(--gf-muted)" }}>
                {isEn ? "Asian BMI" : "BMI chuẩn Châu Á"}
              </div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                {bmiResult.bmi}
              </div>
              <div style={{ fontSize: 12, color: "var(--gf-accent)", fontWeight: 500, marginTop: 2 }}>
                {bmiLabel}
              </div>
            </div>

            <div className="gf-stat-box">
              <div style={{ fontSize: 12, color: "var(--gf-muted)" }}>
                {isEn ? "Est. Body Fat (Deurenberg)" : "% mỡ ước tính (Deurenberg)"}
              </div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                {bodyFatEst != null ? `~${bodyFatEst}%` : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--gf-muted)", marginTop: 2 }}>
                {bodyFatEst != null
                  ? "1.2×BMI + 0.23×age − 10.8×sex − 5.4"
                  : isEn
                    ? "For adults ≥ 18 with Male/Female gender"
                    : "Áp dụng cho người ≥ 18 tuổi, giới tính Nam/Nữ"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ position: "relative", display: "flex", height: 8, borderRadius: 4, overflow: "hidden" }}>
              {segments.map((seg) => (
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
              {segments.map((seg) => (
                <span key={seg.label}>{seg.label}</span>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
