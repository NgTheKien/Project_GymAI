import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import {
  computeDeurenbergBodyFatPct,
  estimateSessionMetCalories,
  type BiologicalSex,
} from "../../shared/ui/gymFlowHelpers";
import {
  bodyMeasurementApi,
  type BodyMeasurementHistoryResponse,
} from "./bodyMeasurementApi";

export function BodyMetricsTrackerCard({ onChanged }: { onChanged?: () => void }) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [history, setHistory] = useState<BodyMeasurementHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [measuredDate, setMeasuredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState("65");
  const [heightCm, setHeightCm] = useState("170");
  const [waistCm, setWaistCm] = useState("");
  const [note, setNote] = useState("");

  // Integrated Deurenberg & MET reference inputs bound to live DB weight/BMI
  const [age, setAge] = useState("24");
  const [sex, setSex] = useState<BiologicalSex>("MALE");
  const [sessionMin, setSessionMin] = useState("45");
  const [metValue, setMetValue] = useState("6.0");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const data = await bodyMeasurementApi.getHistory();
    setHistory(data);
    if (data?.items[0]) {
      setWeightKg(String(data.items[0].weightKg));
      setHeightCm(String(data.items[0].heightCm));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const w = Number(weightKg);
    const h = Number(heightCm);
    const waist = waistCm.trim() ? Number(waistCm) : null;

    if (!Number.isFinite(w) || w < 20 || w > 300) {
      setErrorMsg(isEn ? "Weight must be between 20 and 300 kg." : "Cân nặng phải nằm trong khoảng 20–300 kg.");
      return;
    }
    if (!Number.isFinite(h) || h < 100 || h > 250) {
      setErrorMsg(isEn ? "Height must be between 100 and 250 cm." : "Chiều cao phải nằm trong khoảng 100–250 cm.");
      return;
    }

    setSaving(true);
    try {
      await bodyMeasurementApi.create({
        measuredDate,
        weightKg: w,
        heightCm: h,
        waistCm: waist != null && Number.isFinite(waist) ? waist : null,
        note: note.trim() || undefined,
      });
      setNote("");
      setWaistCm("");
      await loadHistory();
      onChanged?.();
    } catch {
      setErrorMsg(
        isEn
          ? "Could not save measurement. Please verify login status."
          : "Không lưu được chỉ số. Vui lòng kiểm tra trạng thái đăng nhập."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await bodyMeasurementApi.remove(id);
    if (ok) {
      await loadHistory();
      onChanged?.();
    }
  };

  const chartPoints = useMemo(() => {
    const items = history?.items ?? [];
    if (items.length < 2) return null;
    const chrono = [...items].slice(0, 12).reverse();
    const weights = chrono.map((x) => x.weightKg);
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const span = Math.max(1, maxW - minW);
    const width = 440;
    const height = 104;
    const padX = 18;
    const padY = 14;

    const coords = chrono.map((item, idx) => {
      const x = padX + (idx / (chrono.length - 1)) * (width - padX * 2);
      const y = height - padY - ((item.weightKg - minW) / span) * (height - padY * 2);
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, item };
    });

    return {
      width,
      height,
      polyline: coords.map((c) => `${c.x},${c.y}`).join(" "),
      coords,
      minW,
      maxW,
    };
  }, [history]);

  const summary = history?.summary;
  const items = history?.items ?? [];
  const activeWeight = summary?.latestWeightKg ?? (Number(weightKg) || null);
  const activeBmi = summary?.latestBmi ?? null;
  const estBodyFat = useMemo(
    () => computeDeurenbergBodyFatPct(activeBmi, Number(age), sex),
    [activeBmi, age, sex]
  );
  const estCalories = useMemo(
    () => estimateSessionMetCalories(activeWeight, Number(sessionMin), Number(metValue)),
    [activeWeight, sessionMin, metValue]
  );

  return (
    <SectionCard
      title={isEn ? "Body Composition & Weight Trend" : "Chỉ số cơ thể, % mỡ Deurenberg & Xu hướng cân nặng"}
      subtitle={
        isEn
          ? "Persisted to database with WHO Asian BMI classification, body fat estimate, and MET burn."
          : "Lưu trữ cơ sở dữ liệu kết hợp phân loại BMI chuẩn Châu Á (WHO), ước tính % mỡ và calo MET."
      }
      actions={
        <StatusBadge tone="accent" dot={false}>
          {summary?.totalEntries ?? 0} {isEn ? "records" : "lần đo"}
        </StatusBadge>
      }
    >
      {summary && summary.totalEntries > 0 && (
        <div className="gf-bento-grid">
          <StatTile
            label={isEn ? "Latest Weight" : "Cân nặng gần nhất"}
            value={`${summary.latestWeightKg} kg`}
            hint={
              summary.weightDeltaKg != null
                ? `${summary.weightDeltaKg > 0 ? `+${summary.weightDeltaKg}` : summary.weightDeltaKg} kg`
                : undefined
            }
          />
          <StatTile
            label={isEn ? "Asian BMI" : "BMI chuẩn Châu Á"}
            value={summary.latestBmi ?? "—"}
            hint={isEn ? summary.latestCategoryEn : summary.latestCategoryVi}
            tone="accent"
          />
          <StatTile
            label={isEn ? "Est. Body Fat (Deurenberg)" : "% Mỡ ước tính (Deurenberg)"}
            value={estBodyFat != null ? `${estBodyFat}%` : "—"}
            hint={summary.latestWaistCm != null ? `${isEn ? "Waist" : "Eo"} ${summary.latestWaistCm} cm` : undefined}
          />
          <StatTile
            label={isEn ? "Session Burn (MET)" : "Tiêu hao buổi tập (MET)"}
            value={estCalories != null ? `${estCalories} kcal` : "—"}
            hint={`${sessionMin} ${isEn ? "min" : "phút"}`}
          />
        </div>
      )}

      {chartPoints && (
        <div className="gf-chart-box">
          <div className="gf-chart-box__head">
            <span>{isEn ? "Weight trajectory (kg)" : "Đường xu hướng cân nặng (kg)"}</span>
            <span className="tabular-nums">
              {chartPoints.minW} – {chartPoints.maxW} kg
            </span>
          </div>
          <svg
            viewBox={`0 0 ${chartPoints.width} ${chartPoints.height}`}
            style={{ width: "100%", height: 104, display: "block" }}
            role="img"
            aria-label={isEn ? "Weight trend line chart" : "Biểu đồ đường xu hướng cân nặng"}
          >
            <polyline
              fill="none"
              stroke="var(--gf-accent, #0f766e)"
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={chartPoints.polyline}
            />
            {chartPoints.coords.map((pt) => (
              <circle
                key={pt.item.id}
                cx={pt.x}
                cy={pt.y}
                r="3.5"
                fill="var(--gf-accent, #0f766e)"
              >
                <title>{`${pt.item.measuredDate}: ${pt.item.weightKg} kg (BMI ${pt.item.asianBmi})`}</title>
              </circle>
            ))}
          </svg>
        </div>
      )}

      <div className="gf-form-grid">
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Age (Deurenberg)" : "Tuổi (tính % mỡ)"}</span>
          <input className="input" type="number" min={12} max={90} value={age} onChange={(e) => setAge(e.target.value)} />
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Sex" : "Giới tính sinh học"}</span>
          <select className="select" value={sex} onChange={(e) => setSex(e.target.value as BiologicalSex)}>
            <option value="MALE">{isEn ? "Male" : "Nam"}</option>
            <option value="FEMALE">{isEn ? "Female" : "Nữ"}</option>
          </select>
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Workout duration (min)" : "Thời lượng tập (phút)"}</span>
          <input className="input" type="number" min={10} max={240} value={sessionMin} onChange={(e) => setSessionMin(e.target.value)} />
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Intensity (MET)" : "Cường độ (MET)"}</span>
          <select className="select" value={metValue} onChange={(e) => setMetValue(e.target.value)}>
            <option value="3.5">{isEn ? "Light / Mobility (3.5)" : "Nhẹ / Giãn cơ (3.5)"}</option>
            <option value="6.0">{isEn ? "Strength Training (6.0)" : "Tập tạ trung bình (6.0)"}</option>
            <option value="8.0">{isEn ? "HIIT / Intense (8.0)" : "Cường độ cao HIIT (8.0)"}</option>
          </select>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="gf-form-grid gf-divider-top">
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Date" : "Ngày đo"}</span>
          <input className="input" type="date" value={measuredDate} onChange={(e) => setMeasuredDate(e.target.value)} required />
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Weight (kg)" : "Cân nặng (kg)"}</span>
          <input className="input" type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Height (cm)" : "Chiều cao (cm)"}</span>
          <input className="input" type="number" step="0.5" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} required />
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Waist (cm)" : "Vòng eo (cm)"}</span>
          <input className="input" type="number" step="0.5" placeholder="76" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} />
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Note" : "Ghi chú"}</span>
          <input
            className="input"
            type="text"
            placeholder={isEn ? "Morning fasted" : "Đo sáng sau ngủ dậy"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <button type="submit" disabled={saving} className="gf-btn gf-btn--primary">
          {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save measurement" : "Lưu lần đo"}
        </button>
      </form>

      {errorMsg && <p className="gf-error-text">{errorMsg}</p>}

      {loading ? (
        <p className="gf-card__sub">{isEn ? "Loading measurement history..." : "Đang tải lịch sử chỉ số..."}</p>
      ) : items.length > 0 ? (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{isEn ? "Date" : "Ngày đo"}</th>
                <th>{isEn ? "Weight" : "Cân nặng"}</th>
                <th>{isEn ? "Asian BMI" : "BMI Châu Á"}</th>
                <th>{isEn ? "Waist" : "Vòng eo"}</th>
                <th>{isEn ? "Note" : "Ghi chú"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 8).map((row) => (
                <tr key={row.id}>
                  <td className="tabular-nums" style={{ fontWeight: 500 }}>{row.measuredDate}</td>
                  <td className="tabular-nums">{row.weightKg} kg</td>
                  <td className="tabular-nums">
                    {row.asianBmi} · {isEn ? row.bmiCategoryEn : row.bmiCategoryVi}
                  </td>
                  <td className="tabular-nums">{row.waistCm != null ? `${row.waistCm} cm` : "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{row.note ?? "—"}</td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="gf-btn gf-btn--sm gf-btn--danger"
                      onClick={() => void handleDelete(row.id)}
                    >
                      {isEn ? "Delete" : "Xóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={isEn ? "No measurements saved yet" : "Chưa có lần đo cơ thể nào"}
          description={isEn ? "Record your first entry above to track BMI and weight trajectory." : "Nhập lần đo đầu tiên ở trên để theo dõi xu hướng cân nặng và BMI."}
        />
      )}
    </SectionCard>
  );
}
