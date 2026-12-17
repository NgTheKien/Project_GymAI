import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  readinessApi,
  type ReadinessHistoryResponse,
  type ReadinessStatus,
} from "./readinessApi";

const STATUS_META: Record<ReadinessStatus, { vi: string; en: string; color: string }> = {
  READY: { vi: "Sẵn sàng", en: "Ready", color: "#0f766e" },
  MODERATE: { vi: "Trung bình", en: "Moderate", color: "#b45309" },
  DELOAD: { vi: "Cần giảm tải", en: "Deload", color: "#dc2626" },
};

export function DailyReadinessCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [history, setHistory] = useState<ReadinessHistoryResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [checkDate, setCheckDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sleepHours, setSleepHours] = useState("7.5");
  const [sorenessLevel, setSorenessLevel] = useState(2);
  const [stressLevel, setStressLevel] = useState(2);
  const [energyLevel, setEnergyLevel] = useState(4);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const res = await readinessApi.getMyHistory();
    setHistory(res);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const sleep = Number(sleepHours);
    if (!Number.isFinite(sleep) || sleep < 0 || sleep > 16) {
      setErrorMsg(isEn ? "Sleep hours must be between 0 and 16." : "Giờ ngủ phải từ 0 đến 16 giờ.");
      return;
    }

    setSaving(true);
    try {
      await readinessApi.upsertCheckIn({
        checkDate,
        sleepHours: sleep,
        sorenessLevel,
        stressLevel,
        energyLevel,
        note: note.trim() || undefined,
      });
      setNote("");
      await load();
    } catch {
      setErrorMsg(
        isEn
          ? "Could not save check-in. Please verify login status."
          : "Không lưu được check-in. Vui lòng kiểm tra đăng nhập."
      );
    } finally {
      setSaving(false);
    }
  };

  const bars = useMemo(() => {
    const items = history?.items ?? [];
    return [...items].slice(0, 10).reverse();
  }, [history]);

  const summary = history?.summary;
  const latestMeta = summary?.latestStatusCode ? STATUS_META[summary.latestStatusCode] : null;

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Daily Readiness & Recovery Check-In (DB)" : "Chỉ số Sẵn sàng & Phục hồi hằng ngày (DB)"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "10-second pre-workout check: scores below 55 recommend a light 10–15% deload."
              : "Check-in 10 giây trước buổi tập: dưới 55 điểm tự gợi ý giảm 10–15% khối lượng."}
          </p>
        </div>
        {latestMeta && summary?.latestScore != null && (
          <span
            className="gymai-chip tabular-nums"
            style={{ fontWeight: 600, color: latestMeta.color }}
          >
            {summary.latestScore}/100 · {isEn ? latestMeta.en : latestMeta.vi}
          </span>
        )}
      </div>

      {summary && summary.totalCheckIns > 0 && (
        <div className="gf-role-metrics">
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Latest Score" : "Điểm gần nhất"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.latestScore}/100</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "7-Day Average" : "Trung bình 7 ngày"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.avg7DayScore ?? "—"}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Total Check-ins" : "Tổng số ngày ghi"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.totalCheckIns}</div>
          </div>
        </div>
      )}

      {summary?.latestAdviceVi && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            border: "1px solid var(--border-subtle, #e5e7eb)",
            fontSize: 13,
            color: "var(--text-secondary)",
          }}
        >
          <strong style={{ fontWeight: 600, color: "var(--text-primary)" }}>
            {isEn ? "Guidance: " : "Khuyến nghị hôm nay: "}
          </strong>
          {isEn ? summary.latestAdviceEn : summary.latestAdviceVi}
        </div>
      )}

      {bars.length > 0 && (
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            border: "1px solid var(--border-subtle, #e5e7eb)",
            background: "var(--bg-canvas, #f4f6f8)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
            <span>{isEn ? "Recent readiness trend (0–100)" : "Xu hướng điểm sẵn sàng gần đây (0–100)"}</span>
            <span>{isEn ? "Deload line: 55" : "Ngưỡng deload: 55"}</span>
          </div>
          <svg
            viewBox="0 0 420 96"
            style={{ width: "100%", height: 96, display: "block" }}
            role="img"
            aria-label={isEn ? "Readiness bar chart" : "Biểu đồ cột điểm sẵn sàng"}
          >
            <line
              x1="0"
              y1="44"
              x2="420"
              y2="44"
              stroke="#dc2626"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {bars.map((item, idx) => {
              const slotW = 420 / Math.max(bars.length, 1);
              const barW = Math.min(28, slotW - 8);
              const barH = Math.max(6, (item.readinessScore / 100) * 80);
              const x = idx * slotW + (slotW - barW) / 2;
              const y = 88 - barH;
              const fill = STATUS_META[item.statusCode]?.color ?? "#0f766e";
              return (
                <rect key={item.id} x={x} y={y} width={barW} height={barH} rx="4" fill={fill} fillOpacity="0.85">
                  <title>{`${item.checkDate}: ${item.readinessScore}/100 (${item.sleepHours}h)`}</title>
                </rect>
              );
            })}
          </svg>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="gf-inline-grid">
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Date" : "Ngày check-in"}</span>
            <input className="input" type="date" value={checkDate} onChange={(e) => setCheckDate(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Sleep (hours)" : "Giờ ngủ (giờ)"}</span>
            <input className="input" type="number" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Soreness (1 fresh – 5 sore)" : "Độ mỏi cơ (1 nhẹ – 5 rất mỏi)"}</span>
            <select className="select" value={sorenessLevel} onChange={(e) => setSorenessLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Stress (1 calm – 5 high)" : "Căng thẳng (1 thấp – 5 cao)"}</span>
            <select className="select" value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Energy (1 low – 5 high)" : "Năng lượng (1 thấp – 5 sung sức)"}</span>
            <select className="select" value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            className="input"
            style={{ flex: "1 1 240px" }}
            placeholder={isEn ? "Optional note (e.g. slight knee stiffness)" : "Ghi chú nhanh (vd: hơi mỏi đùi sau buổi Squat)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            type="submit"
            disabled={saving}
            className="gymai-btn gymai-btn--primary"
            style={{ minHeight: 38, padding: "0 16px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
          >
            {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save Check-In" : "Lưu chỉ số sẵn sàng"}
          </button>
        </div>
        {errorMsg && <p style={{ margin: 0, fontSize: 13, color: "#dc2626" }}>{errorMsg}</p>}
      </form>
    </section>
  );
}
