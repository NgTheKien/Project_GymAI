import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import { authApi } from "../auth/authApi";
import {
  computeDeurenbergBodyFatPct,
  estimateSessionMetCalories,
  type BiologicalSex,
} from "../../shared/ui/gymFlowHelpers";
import {
  bodyMeasurementApi,
  type BodyMeasurementHistoryResponse,
} from "./bodyMeasurementApi";

const PAGE_SIZE = 6;

export function BodyMetricsTrackerCard({ onChanged }: { onChanged?: () => void }) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [history, setHistory] = useState<BodyMeasurementHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [measuredDate, setMeasuredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState("65");
  const [heightCm, setHeightCm] = useState("170");
  const [waistCm, setWaistCm] = useState("");
  const [note, setNote] = useState("");

  // Integrated Deurenberg & MET reference inputs bound to live DB weight/BMI + Profile
  const [age, setAge] = useState("24");
  const [sex, setSex] = useState<BiologicalSex>("MALE");
  const [sessionMin, setSessionMin] = useState("45");
  const [metValue, setMetValue] = useState("6.0");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const data = await bodyMeasurementApi.getHistory();
    setHistory(data);
    if (data?.items[0]) {
      setWeightKg(String(data.items[0].weightKg));
      setHeightCm(String(data.items[0].heightCm));
    }
    setPage(0);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadHistory();
    authApi
      .getMe()
      .then((res) => {
        const mp = res.data?.memberProfile ?? res.data?.profile;
        if (mp?.birthYear) {
          const calcAge = new Date().getFullYear() - mp.birthYear;
          if (calcAge >= 12 && calcAge <= 95) setAge(String(calcAge));
        }
        if (mp?.gender === "FEMALE" || mp?.gender === "MALE") {
          setSex(mp.gender);
        }
      })
      .catch(() => {
        // Non-blocking fallback to default age/sex
      });
  }, [loadHistory]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const w = Number(weightKg);
    const h = Number(heightCm);
    const waist = waistCm.trim() ? Number(waistCm) : null;

    if (!measuredDate || measuredDate > todayIso) {
      setErrorMsg(isEn ? "Measurement date cannot be in the future." : "Ngày đo không được ở tương lai.");
      return;
    }
    if (!Number.isFinite(w) || w < 20 || w > 300) {
      setErrorMsg(isEn ? "Weight must be between 20 and 300 kg." : "Cân nặng phải nằm trong khoảng 20–300 kg.");
      return;
    }
    if (!Number.isFinite(h) || h < 100 || h > 250) {
      setErrorMsg(isEn ? "Height must be between 100 and 250 cm." : "Chiều cao phải nằm trong khoảng 100–250 cm.");
      return;
    }
    if (waist != null && (!Number.isFinite(waist) || waist < 40 || waist > 200)) {
      setErrorMsg(isEn ? "Waist must be between 40 and 200 cm." : "Vòng eo phải nằm trong khoảng 40–200 cm.");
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
    setErrorMsg(null);
    setDeletingId(id);
    try {
      const ok = await bodyMeasurementApi.remove(id);
      if (ok) {
        setConfirmDeleteId(null);
        await loadHistory();
        onChanged?.();
      } else {
        setErrorMsg(isEn ? "Could not delete measurement." : "Không xóa được lần đo này.");
      }
    } catch {
      setErrorMsg(isEn ? "Could not delete measurement." : "Không xóa được lần đo này.");
    } finally {
      setDeletingId(null);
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
        <div className="gf-inline-row" style={{ gap: 10, flexWrap: "wrap" }}>
          <span className="gf-pill-stat">
            <span>{isEn ? "Est. Body Fat (Deurenberg)" : "% Mỡ ước tính (Deurenberg)"}:</span>
            <strong className="tabular-nums">{estBodyFat != null ? `${estBodyFat}%` : "—"}</strong>
          </span>
          <span className="gf-pill-stat">
            <span>{isEn ? "Session Burn (MET)" : "Tiêu hao buổi tập (MET)"}:</span>
            <strong className="tabular-nums">{estCalories != null ? `${estCalories} kcal` : "—"}</strong>
            <span className="cb-muted">({sessionMin} {isEn ? "min" : "phút"})</span>
          </span>
        </div>
      )}

      {chartPoints && (
        <div className="gf-chart-box">
          <div className="gf-chart-box__head">
            <span>{isEn ? "Weight trajectory (kg)" : "Đường xu hướng cân nặng (kg)"}</span>
            <span className="tabular-nums">
              {hoveredIdx != null && chartPoints.coords[hoveredIdx]
                ? `${chartPoints.coords[hoveredIdx].item.measuredDate}: ${chartPoints.coords[hoveredIdx].item.weightKg} kg (BMI ${chartPoints.coords[hoveredIdx].item.asianBmi})`
                : `${chartPoints.minW} – ${chartPoints.maxW} kg`}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${chartPoints.width} ${chartPoints.height + 18}`}
            style={{ width: "100%", height: 144, display: "block" }}
            role="img"
            aria-label={isEn ? "Weight trend line chart" : "Biểu đồ đường xu hướng cân nặng"}
          >
            {[0.2, 0.5, 0.8].map((ratio) => {
              const y = Math.round((14 + ratio * (chartPoints.height - 28)) * 10) / 10;
              return (
                <line
                  key={ratio}
                  x1={18}
                  y1={y}
                  x2={chartPoints.width - 18}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={0.08}
                  strokeDasharray="3 4"
                />
              );
            })}
            <polyline
              fill="none"
              stroke="var(--gf-accent, #1B4332)"
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={chartPoints.polyline}
            />
            {chartPoints.coords.map((pt, idx) => (
              <g key={pt.item.id}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredIdx === idx ? 5.5 : 3.8}
                  fill="var(--gf-accent, #1B4332)"
                  style={{ cursor: "pointer", transition: "r 120ms ease" }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <title>{`${pt.item.measuredDate}: ${pt.item.weightKg} kg (BMI ${pt.item.asianBmi})`}</title>
                </circle>
                {(idx === 0 || idx === chartPoints.coords.length - 1 || idx === Math.floor(chartPoints.coords.length / 2)) && (
                  <text
                    x={pt.x}
                    y={chartPoints.height + 12}
                    textAnchor={idx === 0 ? "start" : idx === chartPoints.coords.length - 1 ? "end" : "middle"}
                    fontSize="10"
                    fill="currentColor"
                    opacity="0.55"
                  >
                    {pt.item.measuredDate.slice(5)}
                  </text>
                )}
              </g>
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
          <input className="input" type="date" max={todayIso} value={measuredDate} onChange={(e) => setMeasuredDate(e.target.value)} required />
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
              {items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((row) => (
                <tr key={row.id}>
                  <td className="tabular-nums" style={{ fontWeight: 500 }}>{row.measuredDate}</td>
                  <td className="tabular-nums">{row.weightKg} kg</td>
                  <td className="tabular-nums">
                    {row.asianBmi} · {isEn ? row.bmiCategoryEn : row.bmiCategoryVi}
                  </td>
                  <td className="tabular-nums">{row.waistCm != null ? `${row.waistCm} cm` : "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{row.note ?? "—"}</td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {confirmDeleteId === row.id ? (
                      <span style={{ display: "inline-flex", gap: 6 }}>
                        <button
                          type="button"
                          className="gf-btn gf-btn--sm gf-btn--danger"
                          disabled={deletingId === row.id}
                          onClick={() => void handleDelete(row.id)}
                        >
                          {deletingId === row.id ? (isEn ? "Deleting..." : "Đang xóa...") : (isEn ? "Confirm" : "Xác nhận")}
                        </button>
                        <button
                          type="button"
                          className="gf-btn gf-btn--sm"
                          disabled={deletingId === row.id}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          {isEn ? "Cancel" : "Hủy"}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="gf-btn gf-btn--sm gf-btn--danger"
                        onClick={() => setConfirmDeleteId(row.id)}
                      >
                        {isEn ? "Delete" : "Xóa"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12, display: "flex", justifyContent: "center" }}>
            <MorphingPageDots
              total={Math.ceil(items.length / PAGE_SIZE)}
              activeIndex={page}
              onChange={setPage}
            />
          </div>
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
