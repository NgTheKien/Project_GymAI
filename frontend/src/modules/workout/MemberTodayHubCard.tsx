import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  coachingNoteApi,
  type CoachingNoteItem,
} from "../coaching/coachingNoteApi";
import {
  readinessApi,
  type ReadinessStatus,
  type ReadinessSummary,
} from "../readiness/readinessApi";

interface MemberTodayHubCardProps {
  onReadinessChange?: (statusCode: ReadinessStatus | null) => void;
  onApplyDeloadToDraft?: () => void;
  onOpenWorkspace?: () => void;
}

const READINESS_BADGE: Record<
  ReadinessStatus,
  { vi: string; en: string; color: string }
> = {
  READY: { vi: "Sẵn sàng", en: "Ready", color: "var(--status-success)" },
  MODERATE: { vi: "Vừa phải", en: "Moderate", color: "var(--status-warning)" },
  DELOAD: { vi: "Nên giảm tải", en: "Deload", color: "var(--status-danger)" },
};

export function MemberTodayHubCard({
  onReadinessChange,
  onApplyDeloadToDraft,
  onOpenWorkspace,
}: MemberTodayHubCardProps) {
  const { locale, t } = useLocale();
  const isEn = locale === "en";

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ReadinessSummary | null>(null);
  const [notes, setNotes] = useState<CoachingNoteItem[]>([]);
  const [ackingId, setAckingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const [readinessRes, notesRes] = await Promise.all([
        readinessApi.getMyHistory(),
        coachingNoteApi.listMine(),
      ]);
      if (!active) return;
      const nextSummary = readinessRes?.summary ?? null;
      setSummary(nextSummary);
      onReadinessChange?.(nextSummary?.latestStatusCode ?? null);
      setNotes(notesRes?.items ?? []);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const unacknowledged = notes.filter((n) => !n.acknowledgedAt);
  const status = summary?.latestStatusCode ?? null;
  const badge = status ? READINESS_BADGE[status] : null;

  const handleAcknowledge = async (noteId: number) => {
    setAckingId(noteId);
    const updated = await coachingNoteApi.acknowledge(noteId);
    if (updated) {
      setNotes((prev) =>
        prev.map((item) => (item.id === noteId ? updated : item))
      );
    }
    setAckingId(null);
  };

  if (loading) {
    return (
      <section
        className="gymai-card"
        style={{ marginBottom: 18, padding: 16 }}
        aria-label={t("Tổng quan buổi tập hôm nay", "Today's Training Hub")}
      >
        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
          {t("Đang đồng bộ phục hồi & ghi chú HLV...", "Syncing readiness & coach notes...")}
        </div>
      </section>
    );
  }

  return (
    <section
      className="gymai-card"
      style={{
        marginBottom: 18,
        padding: 18,
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: 16,
      }}
      aria-label={t("Tổng quan buổi tập hôm nay", "Today's Training Hub")}
    >
      {/* Left: Daily Readiness & Auto-Deload */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: 14,
          borderRadius: 8,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
            {t("Phục hồi hôm nay", "Today's Readiness")}
          </span>
          {badge && summary?.latestScore != null ? (
            <span
              className="tabular-nums"
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: badge.color,
                border: `1px solid ${badge.color}`,
                borderRadius: 999,
                padding: "2px 10px",
              }}
            >
              {summary.latestScore}/100 · {isEn ? badge.en : badge.vi}
            </span>
          ) : (
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {t("Chưa check-in", "Not checked in")}
            </span>
          )}
        </div>

        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--text-secondary)" }}>
          {summary?.latestScore != null
            ? isEn
              ? summary.latestAdviceEn
              : summary.latestAdviceVi
            : t(
                "Hãy check-in giấc ngủ & độ mỏi trước khi nâng tạ để AI gợi ý tải phù hợp.",
                "Check in your sleep and soreness before lifting so AI can calibrate today's load."
              )}
        </p>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
          {status === "DELOAD" && onApplyDeloadToDraft && (
            <Button variant="primary" size="sm" onClick={onApplyDeloadToDraft}>
              {t(
                "Áp dụng giảm tải -12,5% hôm nay",
                "Apply -12.5% deload to today's sets"
              )}
            </Button>
          )}
          <Link to="/member/body">
            <Button variant="secondary" size="sm">
              {summary?.latestScore != null
                ? t("Cập nhật phục hồi", "Update readiness")
                : t("Check-in phục hồi", "Check in readiness")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Right: Unacknowledged PT Coaching Notes */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: 14,
          borderRadius: 8,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
            {t("Ghi chú từ HLV", "Coach Notes")}
          </span>
          <span
            className="tabular-nums"
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: unacknowledged.length > 0 ? "var(--status-warning)" : "var(--status-success)",
            }}
          >
            {unacknowledged.length > 0
              ? t(`${unacknowledged.length} chưa xác nhận`, `${unacknowledged.length} pending`)
              : t("Đã tiếp thu đủ", "All acknowledged")}
          </span>
        </div>

        {unacknowledged.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--text-secondary)" }}>
            {t(
              "Bạn đã xác nhận toàn bộ góp ý kỹ thuật từ huấn luyện viên.",
              "You have acknowledged all technique feedback from your coach."
            )}
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {unacknowledged.slice(0, 2).map((note) => (
              <div
                key={note.id}
                style={{
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>
                    {note.exerciseName} · {note.trainerName}
                    {note.priority === "HIGH" && (
                      <span style={{ color: "var(--status-danger)", marginLeft: 6 }}>
                        {t("Ưu tiên", "Priority")}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "var(--text-secondary)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {note.content}
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={ackingId === note.id}
                  onClick={() => void handleAcknowledge(note.id)}
                >
                  {t("Đã hiểu & áp dụng", "Acknowledge & apply")}
                </Button>
              </div>
            ))}
          </div>
        )}

        {onOpenWorkspace && (
          <div style={{ marginTop: "auto" }}>
            <Button variant="ghost" size="sm" onClick={onOpenWorkspace}>
              {t("Mở giáo án & lịch sử ghi chú", "Open templates & note history")}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
