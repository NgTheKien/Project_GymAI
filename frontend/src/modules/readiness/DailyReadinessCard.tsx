import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  SectionCard,
  StatusBadge,
  type SemanticTone,
} from "../../shared/ui/GymFlowPrimitives";
import {
  readinessApi,
  type ReadinessHistoryResponse,
  type ReadinessStatus,
} from "./readinessApi";

const STATUS_META: Record<ReadinessStatus, { vi: string; en: string; tone: SemanticTone; fill: string }> = {
  READY: { vi: "Sẵn sàng", en: "Ready", tone: "ok", fill: "#0f766e" },
  MODERATE: { vi: "Trung bình", en: "Moderate", tone: "warn", fill: "#b45309" },
  DELOAD: { vi: "Cần giảm tải", en: "Deload", tone: "danger", fill: "#dc2626" },
};

export function DailyReadinessCard({ onChanged }: { onChanged?: () => void }) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [history, setHistory] = useState<ReadinessHistoryResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [checkDate, setCheckDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sleepHours, setSleepHours] = useState("7.5");
  const [sorenessLevel, setSorenessLevel] = useState(2);
  const [stressLevel, setStressLevel] = useState(2);
  const [energyLevel, setEnergyLevel] = useState(4);
  const [note, setNote] = useState("");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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
    if (!checkDate || checkDate > todayIso) {
      setErrorMsg(isEn ? "Check-in date cannot be in the future." : "Ngày check-in không được ở tương lai.");
      return;
    }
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
      onChanged?.();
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
    <SectionCard
      title={isEn ? "Daily Readiness & Recovery Check-In" : "Chỉ số Sẵn sàng & Phục hồi hằng ngày"}
      subtitle={
        isEn
          ? "10-second pre-workout check: scores below 55 recommend a light 10–15% deload."
          : "Check-in 10 giây trước buổi tập: dưới 55 điểm tự gợi ý giảm 10–15% khối lượng."
      }
      actions={
        latestMeta && summary?.latestScore != null ? (
          <StatusBadge tone={latestMeta.tone}>
            {summary.latestScore}/100 · {isEn ? latestMeta.en : latestMeta.vi}
          </StatusBadge>
        ) : undefined
      }
    >
      {summary?.latestAdviceVi && (
        <div className="gf-callout">
          <strong>{isEn ? "Guidance: " : "Khuyến nghị hôm nay: "}</strong>
          {isEn ? summary.latestAdviceEn : summary.latestAdviceVi}
        </div>
      )}

      {bars.length > 0 && (
        <div className="gf-chart-box">
          <div className="gf-chart-box__head">
            <span>{isEn ? "Recent readiness trend (0–100)" : "Xu hướng điểm sẵn sàng gần đây (0–100)"}</span>
            <span className="tabular-nums">
              {hoveredIdx != null && bars[hoveredIdx]
                ? `${bars[hoveredIdx].checkDate}: ${bars[hoveredIdx].readinessScore}/100 (${bars[hoveredIdx].sleepHours}h)`
                : isEn
                  ? "Deload line: 55"
                  : "Ngưỡng deload: 55"}
            </span>
          </div>
          <svg
            viewBox="0 0 420 116"
            style={{ width: "100%", height: 132, display: "block" }}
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
              const fill = STATUS_META[item.statusCode]?.fill ?? "#0f766e";
              return (
                <g key={item.id}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="4"
                    fill={fill}
                    fillOpacity={hoveredIdx === idx ? 1 : 0.85}
                    style={{ cursor: "pointer", transition: "fill-opacity 120ms ease" }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <title>{`${item.checkDate}: ${item.readinessScore}/100 (${item.sleepHours}h)`}</title>
                  </rect>
                  <text
                    x={x + barW / 2}
                    y={106}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="currentColor"
                    opacity="0.55"
                  >
                    {item.checkDate.slice(5)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <form onSubmit={handleSubmit} className="gf-stack">
        <div className="gf-form-grid">
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Date" : "Ngày check-in"}</span>
            <input className="input" type="date" max={todayIso} value={checkDate} onChange={(e) => setCheckDate(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Sleep (hours)" : "Giờ ngủ (giờ)"}</span>
            <input className="input" type="number" min={0} max={16} step="0.5" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Soreness (1–5)" : "Độ mỏi cơ (1–5)"}</span>
            <select className="select" value={sorenessLevel} onChange={(e) => setSorenessLevel(Number(e.target.value))}>
              <option value={1}>{isEn ? "1 — Fresh / No soreness" : "1 — Hoàn toàn thoải mái"}</option>
              <option value={2}>{isEn ? "2 — Mild tightness" : "2 — Hơi căng nhẹ"}</option>
              <option value={3}>{isEn ? "3 — Moderate soreness" : "3 — Mỏi cơ vừa"}</option>
              <option value={4}>{isEn ? "4 — Heavy soreness" : "4 — Mỏi nhiều"}</option>
              <option value={5}>{isEn ? "5 — Severe / Painful" : "5 — Rất đau mỏi"}</option>
            </select>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Stress (1–5)" : "Căng thẳng (1–5)"}</span>
            <select className="select" value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value))}>
              <option value={1}>{isEn ? "1 — Very calm" : "1 — Rất thư giãn"}</option>
              <option value={2}>{isEn ? "2 — Low stress" : "2 — Ít căng thẳng"}</option>
              <option value={3}>{isEn ? "3 — Moderate" : "3 — Bình thường"}</option>
              <option value={4}>{isEn ? "4 — High stress" : "4 — Căng thẳng cao"}</option>
              <option value={5}>{isEn ? "5 — Overwhelmed" : "5 — Quá tải / Kiệt sức"}</option>
            </select>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Energy (1–5)" : "Năng lượng (1–5)"}</span>
            <select className="select" value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value))}>
              <option value={1}>{isEn ? "1 — Exhausted" : "1 — Rất mệt"}</option>
              <option value={2}>{isEn ? "2 — Low energy" : "2 — Hơi uể oải"}</option>
              <option value={3}>{isEn ? "3 — Average" : "3 — Trung bình"}</option>
              <option value={4}>{isEn ? "4 — Good energy" : "4 — Sung sức"}</option>
              <option value={5}>{isEn ? "5 — Peak readiness" : "5 — Đỉnh cao phong độ"}</option>
            </select>
          </label>
        </div>

        <div className="gf-inline-row">
          <input
            className="input"
            style={{ flex: "1 1 240px" }}
            placeholder={isEn ? "Optional note (e.g. slight knee stiffness)" : "Ghi chú nhanh (vd: hơi mỏi đùi sau buổi Squat)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="submit" disabled={saving} className="gf-btn gf-btn--primary">
            {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save Check-In" : "Lưu chỉ số sẵn sàng"}
          </button>
        </div>
        {errorMsg && <p className="gf-error-text">{errorMsg}</p>}
      </form>
    </SectionCard>
  );
}
