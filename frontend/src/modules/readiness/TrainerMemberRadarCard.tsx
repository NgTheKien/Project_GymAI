import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  readinessApi,
  type RadarRiskLevel,
  type TrainerRadarResponse,
} from "./readinessApi";

type RadarFilter = "ALL" | RadarRiskLevel;

const RISK_STYLE: Record<RadarRiskLevel, { vi: string; en: string; color: string }> = {
  HIGH: { vi: "Cần chú ý ngay", en: "High Risk", color: "#dc2626" },
  WATCH: { vi: "Theo dõi", en: "Watch", color: "#b45309" },
  STABLE: { vi: "Ổn định", en: "Stable", color: "#0f766e" },
};

export function TrainerMemberRadarCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [radar, setRadar] = useState<TrainerRadarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<RadarFilter>("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await readinessApi.getTrainerRadar();
    setRadar(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(() => {
    const list = radar?.members ?? [];
    if (filter === "ALL") return list;
    return list.filter((m) => m.riskLevel === filter);
  }, [radar, filter]);

  const summary = radar?.summary;

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
    >
      <div className="gf-role-bar" style={{ padding: 0, border: 0, background: "transparent" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Member Adherence & Recovery Radar (DB)" : "Radar cảnh báo phục hồi & tiếp thu hội viên (DB)"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Flags members with low readiness (< 55) or unacknowledged coaching notes."
              : "Tự động đánh dấu hội viên có điểm phục hồi thấp (dưới 55) hoặc còn ghi chú kỹ thuật chưa xác nhận."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["ALL", "HIGH", "WATCH", "STABLE"] as RadarFilter[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`gf-pill-btn ${filter === mode ? "is-selected" : ""}`}
              onClick={() => setFilter(mode)}
            >
              {mode === "ALL"
                ? isEn ? "All" : "Tất cả"
                : isEn ? RISK_STYLE[mode].en : RISK_STYLE[mode].vi}
            </button>
          ))}
        </div>
      </div>

      {summary && (
        <div className="gf-role-metrics">
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Tracked members" : "Hội viên theo dõi"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.totalTracked}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "High risk" : "Cần chú ý ngay"}</div>
            <div className="gf-role-metric__val tabular-nums" style={{ color: "#dc2626" }}>{summary.highRisk}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Watch" : "Theo dõi"}</div>
            <div className="gf-role-metric__val tabular-nums" style={{ color: "#b45309" }}>{summary.watchCount}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Stable" : "Ổn định"}</div>
            <div className="gf-role-metric__val tabular-nums" style={{ color: "#0f766e" }}>{summary.stableCount}</div>
          </div>
        </div>
      )}

      {loading ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "Loading member radar..." : "Đang tổng hợp tín hiệu hội viên..."}
        </p>
      ) : rows.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "No member alerts in this view." : "Chưa có cảnh báo hội viên nào ở bộ lọc này."}
        </p>
      ) : (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{isEn ? "Member" : "Hội viên"}</th>
                <th>{isEn ? "Readiness" : "Điểm sẵn sàng"}</th>
                <th>{isEn ? "Unread Notes" : "Ghi chú chưa xem"}</th>
                <th>{isEn ? "Status" : "Mức cảnh báo"}</th>
                <th>{isEn ? "Signal" : "Tín hiệu chi tiết"}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const st = RISK_STYLE[m.riskLevel] ?? RISK_STYLE.STABLE;
                return (
                  <tr key={m.memberId}>
                    <td style={{ fontWeight: 500 }}>{m.memberName}</td>
                    <td className="tabular-nums">
                      {m.latestReadinessScore != null ? `${m.latestReadinessScore}/100` : "—"}
                    </td>
                    <td className="tabular-nums">{m.unacknowledgedNotes}</td>
                    <td style={{ fontWeight: 600, color: st.color }}>
                      {isEn ? st.en : st.vi}
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {isEn ? m.reasonEn : m.reasonVi}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
