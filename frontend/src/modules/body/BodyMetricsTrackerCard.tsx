import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  bodyMeasurementApi,
  type BodyMeasurementHistoryResponse,
} from "./bodyMeasurementApi";

export function BodyMetricsTrackerCard() {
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
    const width = 420;
    const height = 104;
    const padX = 16;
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

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Body Measurement History & Weight Trend" : "Nhật ký chỉ số cơ thể & Xu hướng cân nặng (DB)"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Persisted to database with automatic Asian BMI classification and weight delta."
              : "Lưu trực tiếp vào cơ sở dữ liệu, tự phân loại BMI chuẩn Châu Á và theo dõi biến thiên cân nặng."}
          </p>
        </div>
        <span className="gymai-chip tabular-nums" style={{ fontWeight: 500 }}>
          {summary?.totalEntries ?? 0} {isEn ? "records" : "lần đo"}
        </span>
      </div>

      {summary && summary.totalEntries > 0 && (
        <div className="gf-role-metrics">
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Latest Weight" : "Cân nặng gần nhất"}</div>
            <div className="gf-role-metric__val tabular-nums">
              {summary.latestWeightKg} kg
              {summary.weightDeltaKg != null && (
                <span style={{ fontSize: 12, marginLeft: 6, color: "var(--gf-accent, #0f766e)" }}>
                  ({summary.weightDeltaKg > 0 ? `+${summary.weightDeltaKg}` : summary.weightDeltaKg} kg)
                </span>
              )}
            </div>
          </div>

          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Asian BMI" : "BMI chuẩn Châu Á"}</div>
            <div className="gf-role-metric__val tabular-nums">
              {summary.latestBmi} · {isEn ? summary.latestCategoryEn : summary.latestCategoryVi}
            </div>
          </div>

          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Waist" : "Vòng eo"}</div>
            <div className="gf-role-metric__val tabular-nums">
              {summary.latestWaistCm != null ? `${summary.latestWaistCm} cm` : "—"}
            </div>
          </div>
        </div>
      )}

      {chartPoints && (
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            border: "1px solid var(--border-subtle, #e5e7eb)",
            background: "var(--bg-canvas, #f4f6f8)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
            <span>{isEn ? "Weight trend (kg)" : "Biểu đồ xu hướng cân nặng (kg)"}</span>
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
              strokeWidth="2.5"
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

      <form onSubmit={handleSubmit} className="gf-inline-grid" style={{ alignItems: "end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Date" : "Ngày đo"}</span>
          <input
            className="input"
            type="date"
            value={measuredDate}
            onChange={(e) => setMeasuredDate(e.target.value)}
            required
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Weight (kg)" : "Cân nặng (kg)"}</span>
          <input
            className="input"
            type="number"
            step="0.1"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            required
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Height (cm)" : "Chiều cao (cm)"}</span>
          <input
            className="input"
            type="number"
            step="0.5"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            required
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Waist (cm)" : "Vòng eo (cm)"}</span>
          <input
            className="input"
            type="number"
            step="0.5"
            placeholder="76"
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Note" : "Ghi chú"}</span>
          <input
            className="input"
            type="text"
            placeholder={isEn ? "Morning fasted" : "Đo sáng sau ngủ dậy"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="gymai-btn gymai-btn--primary"
          style={{ minHeight: 38, padding: "0 16px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
        >
          {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save measurement" : "Lưu lần đo"}
        </button>
      </form>

      {errorMsg && (
        <p style={{ margin: 0, fontSize: 13, color: "#dc2626" }}>{errorMsg}</p>
      )}

      {loading ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "Loading history..." : "Đang tải lịch sử chỉ số..."}
        </p>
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
                      className="gf-pill-btn"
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
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn
            ? "No body measurements saved yet. Add your first record above."
            : "Chưa có lần đo nào trong cơ sở dữ liệu. Hãy nhập lần đo đầu tiên ở trên."}
        </p>
      )}
    </section>
  );
}
