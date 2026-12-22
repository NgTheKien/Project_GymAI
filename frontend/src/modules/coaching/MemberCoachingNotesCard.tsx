import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import {
  coachingNoteApi,
  type CoachingCategory,
  type CoachingNoteListResponse,
} from "./coachingNoteApi";

type FilterMode = "ALL" | "UNREAD" | "HIGH";

const CATEGORY_LABEL: Record<CoachingCategory, { vi: string; en: string }> = {
  TECHNIQUE: { vi: "Kỹ thuật", en: "Technique" },
  LOAD_ADJUSTMENT: { vi: "Điều chỉnh tạ", en: "Load Adjustment" },
  RECOVERY: { vi: "Phục hồi", en: "Recovery" },
  POSTURE: { vi: "Tư thế", en: "Posture" },
};

export function MemberCoachingNotesCard({ onChanged }: { onChanged?: () => void }) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [data, setData] = useState<CoachingNoteListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await coachingNoteApi.listMine();
    setData(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAck = async (noteId: number) => {
    const updated = await coachingNoteApi.acknowledge(noteId);
    if (updated) {
      await load();
      onChanged?.();
    }
  };

  const visibleItems = useMemo(() => {
    const items = data?.items ?? [];
    if (filter === "UNREAD") return items.filter((i) => !i.acknowledgedAt);
    if (filter === "HIGH") return items.filter((i) => i.priority === "HIGH");
    return items;
  }, [data, filter]);

  const summary = data?.summary;

  return (
    <SectionCard
      title={isEn ? "Coach Technical Feedback & Cues" : "Ghi chú kỹ thuật từ Huấn luyện viên"}
      subtitle={
        isEn
          ? "Review technical cues before starting your session and mark them once applied."
          : "Xem lưu ý kỹ thuật trước khi vào hiệp và xác nhận sau khi đã áp dụng."
      }
      actions={
        <div className="gf-inline-row">
          {(["ALL", "UNREAD", "HIGH"] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`gf-btn gf-btn--sm ${filter === mode ? "gf-btn--primary" : ""}`}
              onClick={() => setFilter(mode)}
            >
              {mode === "ALL"
                ? isEn ? "All" : "Tất cả"
                : mode === "UNREAD"
                  ? isEn ? "Unread" : "Chưa tiếp thu"
                  : isEn ? "High priority" : "Ưu tiên cao"}
            </button>
          ))}
        </div>
      }
    >
      {summary && (
        <div className="gf-bento-grid">
          <StatTile label={isEn ? "Total notes" : "Tổng ghi chú"} value={summary.total} />
          <StatTile
            label={isEn ? "Unread" : "Chưa tiếp thu"}
            value={summary.unacknowledged}
            tone={summary.unacknowledged > 0 ? "warn" : "ok"}
          />
          <StatTile
            label={isEn ? "High priority" : "Ưu tiên cao"}
            value={summary.highPriority}
            tone={summary.highPriority > 0 ? "danger" : "neutral"}
          />
        </div>
      )}

      {loading ? (
        <p className="gf-card__sub">{isEn ? "Loading coach notes..." : "Đang tải ghi chú huấn luyện..."}</p>
      ) : visibleItems.length === 0 ? (
        <EmptyState
          title={isEn ? "No coaching notes in this filter" : "Chưa có ghi chú kỹ thuật nào ở bộ lọc này"}
          description={isEn ? "Your trainer's exercise cues will appear here." : "Phản hồi kỹ thuật từ huấn luyện viên sẽ hiển thị tại đây."}
        />
      ) : (
        <div className="gf-stack">
          {visibleItems.map((note) => {
            const cat = CATEGORY_LABEL[note.category] ?? CATEGORY_LABEL.TECHNIQUE;
            return (
              <article
                key={note.id}
                className={`gf-note-card ${note.acknowledgedAt ? "" : "is-unread"}`}
              >
                <div className="gf-inline-row" style={{ justifyContent: "space-between" }}>
                  <div className="gf-inline-row">
                    <strong style={{ fontSize: 14, fontWeight: 600 }}>{note.exerciseName}</strong>
                    <StatusBadge tone="neutral" dot={false}>
                      {isEn ? cat.en : cat.vi}
                    </StatusBadge>
                    {note.priority === "HIGH" && (
                      <StatusBadge tone="danger">
                        {isEn ? "High Priority" : "Ưu tiên cao"}
                      </StatusBadge>
                    )}
                  </div>
                  <span className="gf-field__label">{note.trainerName}</span>
                </div>

                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--text-secondary)" }}>
                  {note.content}
                </p>

                <div className="gf-inline-row" style={{ justifyContent: "space-between" }}>
                  <span className="gf-field__label tabular-nums">{note.createdAt.slice(0, 10)}</span>
                  {note.acknowledgedAt ? (
                    <StatusBadge tone="ok">{isEn ? "Applied" : "Đã tiếp thu"}</StatusBadge>
                  ) : (
                    <button
                      type="button"
                      className="gf-btn gf-btn--sm gf-btn--primary"
                      onClick={() => void handleAck(note.id)}
                    >
                      {isEn ? "Mark as applied" : "Xác nhận đã tiếp thu"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
