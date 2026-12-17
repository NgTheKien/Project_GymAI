import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  SectionCard,
  StatTile,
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
      {summary && summary.totalCheckIns > 0 && (
        <div className="gf-bento-grid">
          <StatTile
            label={isEn ? "Latest Score" : "Điểm gần nhất"}
            value={`${summary.latestScore}/100`}
            tone={latestMeta?.tone ?? "neutral"}
          />
          <StatTile
            label={isEn ? "7-Day Average" : "Trung bình 7 ngày"}
            value={summary.avg7DayScore ?? "—"}
          />
          <StatTile
            label={isEn ? "Total Check-ins" : "Tổng số ngày ghi"}
            value={summary.totalCheckIns}
          />
        </div>
      )}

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
              const fill = STATUS_META[item.statusCode]?.fill ?? "#0f766e";
              return (
                <rect key={item.id} x={x} y={y} width={barW} height={barH} rx="4" fill={fill} fillOpacity="0.88">
                  <title>{`${item.checkDate}: ${item.readinessScore}/100 (${item.sleepHours}h)`}</title>
                </rect>
              );
            })}
          </svg>
        </div>
      )}

      <form onSubmit={handleSubmit} className="gf-stack">
        <div className="gf-form-grid">
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Date" : "Ngày check-in"}</span>
            <input className="input" type="date" value={checkDate} onChange={(e) => setCheckDate(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Sleep (hours)" : "Giờ ngủ (giờ)"}</span>
            <input className="input" type="number" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Soreness (1–5)" : "Độ mỏi cơ (1–5)"}</span>
            <select className="select" value={sorenessLevel} onChange={(e) => setSorenessLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Stress (1–5)" : "Căng thẳng (1–5)"}</span>
            <select className="select" value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Energy (1–5)" : "Năng lượng (1–5)"}</span>
            <select className="select" value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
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
