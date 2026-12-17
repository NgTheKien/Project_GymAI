import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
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

export function MemberCoachingNotesCard() {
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
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
    >
      <div className="gf-role-bar" style={{ padding: 0, border: 0, background: "transparent" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Coach Technical Feedback & Cues" : "Ghi chú kỹ thuật từ Huấn luyện viên"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Review cues before starting your session and mark them once applied."
              : "Xem lưu ý kỹ thuật trước khi vào hiệp và xác nhận sau khi đã áp dụng."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["ALL", "UNREAD", "HIGH"] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`gf-pill-btn ${filter === mode ? "is-selected" : ""}`}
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
      </div>

      {summary && (
        <div className="gf-role-metrics">
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Total notes" : "Tổng ghi chú"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.total}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Unread" : "Chưa tiếp thu"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.unacknowledged}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "High priority" : "Ưu tiên cao"}</div>
            <div className="gf-role-metric__val tabular-nums">{summary.highPriority}</div>
          </div>
        </div>
      )}

      {loading ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "Loading coach notes..." : "Đang tải ghi chú huấn luyện..."}
        </p>
      ) : visibleItems.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "No coaching notes match this filter." : "Chưa có ghi chú kỹ thuật nào ở bộ lọc này."}
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {visibleItems.map((note) => {
            const cat = CATEGORY_LABEL[note.category] ?? CATEGORY_LABEL.TECHNIQUE;
            return (
              <article
                key={note.id}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: "1px solid var(--border-subtle, #e5e7eb)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 14, fontWeight: 600 }}>{note.exerciseName}</strong>
                    <span className="gymai-chip" style={{ fontSize: 11 }}>
                      {isEn ? cat.en : cat.vi}
                    </span>
                    {note.priority === "HIGH" && (
                      <span
                        className="gymai-chip"
                        style={{ fontSize: 11, color: "#dc2626", borderColor: "rgba(220,38,38,0.35)" }}
                      >
                        {isEn ? "High Priority" : "Ưu tiên cao"}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {note.trainerName}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--text-secondary)" }}>
                  {note.content}
                </p>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="tabular-nums" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {note.createdAt.slice(0, 10)}
                  </span>
                  {note.acknowledgedAt ? (
                    <span style={{ fontSize: 12, fontWeight: 500, color: "var(--gf-accent, #0f766e)" }}>
                      {isEn ? "Applied" : "Đã tiếp thu"}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="gf-pill-btn is-selected"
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
    </section>
  );
}
