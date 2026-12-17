import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatTile,
  StatusBadge,
  type SemanticTone,
} from "../../shared/ui/GymFlowPrimitives";
import {
  readinessApi,
  type RadarRiskLevel,
  type TrainerRadarResponse,
} from "./readinessApi";

type RadarFilter = "ALL" | RadarRiskLevel;

const RISK_STYLE: Record<RadarRiskLevel, { vi: string; en: string; tone: SemanticTone }> = {
  HIGH: { vi: "Cần chú ý ngay", en: "High Risk", tone: "danger" },
  WATCH: { vi: "Theo dõi", en: "Watch", tone: "warn" },
  STABLE: { vi: "Ổn định", en: "Stable", tone: "ok" },
};

export function TrainerMemberRadarCard({
  onSelectMember,
}: {
  onSelectMember?: (memberId: number) => void;
}) {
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
    <SectionCard
      title={isEn ? "Member Adherence & Recovery Radar" : "Radar cảnh báo phục hồi & tiếp thu hội viên"}
      subtitle={
        isEn
          ? "Flags members with low readiness (below 55) or unacknowledged coaching notes."
          : "Tự động đánh dấu hội viên có điểm phục hồi thấp (dưới 55) hoặc còn ghi chú kỹ thuật chưa xác nhận."
      }
      actions={
        <div className="gf-inline-row">
          {(["ALL", "HIGH", "WATCH", "STABLE"] as RadarFilter[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`gf-btn gf-btn--sm ${filter === mode ? "gf-btn--primary" : ""}`}
              onClick={() => setFilter(mode)}
            >
              {mode === "ALL"
                ? isEn ? "All" : "Tất cả"
                : isEn ? RISK_STYLE[mode].en : RISK_STYLE[mode].vi}
            </button>
          ))}
        </div>
      }
    >
      {summary && (
        <div className="gf-bento-grid">
          <StatTile label={isEn ? "Tracked members" : "Hội viên theo dõi"} value={summary.totalTracked} />
          <StatTile label={isEn ? "High risk" : "Cần chú ý ngay"} value={summary.highRisk} tone="danger" />
          <StatTile label={isEn ? "Watch" : "Theo dõi"} value={summary.watchCount} tone="warn" />
          <StatTile label={isEn ? "Stable" : "Ổn định"} value={summary.stableCount} tone="ok" />
        </div>
      )}

      {loading ? (
        <p className="gf-card__sub">{isEn ? "Loading member radar..." : "Đang tổng hợp tín hiệu hội viên..."}</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title={isEn ? "No member alerts in this filter" : "Không có cảnh báo hội viên nào ở bộ lọc này"}
          description={isEn ? "Readiness check-ins and coaching notes feed this radar automatically." : "Dữ liệu check-in sẵn sàng và ghi chú kỹ thuật sẽ tự động tổng hợp tại đây."}
        />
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
                {onSelectMember && <th />}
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
                    <td>
                      <StatusBadge tone={st.tone}>{isEn ? st.en : st.vi}</StatusBadge>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {isEn ? m.reasonEn : m.reasonVi}
                    </td>
                    {onSelectMember && (
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="gf-btn gf-btn--sm"
                          onClick={() => onSelectMember(m.memberId)}
                        >
                          {isEn ? "Send cue" : "Gửi ghi chú"}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
