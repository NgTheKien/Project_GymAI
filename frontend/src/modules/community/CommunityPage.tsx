import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  SegmentedTabs,
  StatusBadge,
  type SemanticTone,
} from "../../shared/ui/GymFlowPrimitives";
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import { authApi, type AssignedTrainer } from "../auth/authApi";
import { useAuth } from "../auth/AuthContext";

interface CoachingNoteItem {
  id: number;
  trainerId: number;
  trainerName: string;
  memberId: number;
  memberName: string;
  exerciseName: string | null;
  category: string | null;
  priority: "HIGH" | "MEDIUM" | "LOW" | string;
  content: string;
  acknowledgedAt: string | null;
  createdAt: string;
}

interface CoachingNoteListResponse {
  summary?: {
    total: number;
    unacknowledged: number;
    highPriority: number;
  };
  items: CoachingNoteItem[];
}

type InboxFilter = "ALL" | "UNREAD" | "HIGH";
const PAGE_SIZE = 5;

const PRIORITY_TONE: Record<string, SemanticTone> = {
  HIGH: "danger",
  MEDIUM: "warn",
  LOW: "neutral",
};

export function CommunityPage() {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const isEn = locale === "en";

  const [notes, setNotes] = useState<CoachingNoteItem[]>([]);
  const [trainer, setTrainer] = useState<AssignedTrainer | null>(null);
  const [filter, setFilter] = useState<InboxFilter>("ALL");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [ackingId, setAckingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const [notesRes, meRes] = await Promise.all([
        apiRequest<CoachingNoteListResponse | CoachingNoteItem[]>("/api/v1/coaching-notes/me"),
        authApi.getMe().catch(() => null),
      ]);

      const raw = notesRes.data;
      const list = Array.isArray(raw) ? raw : raw?.items ?? [];
      setNotes(list);

      const me = meRes?.data;
      const mp = me?.memberProfile ?? me?.profile;
      if (mp?.trainerId && mp?.trainerName) {
        setTrainer({
          id: mp.trainerId,
          fullName: mp.trainerName,
          email: mp.trainerEmail ?? undefined,
          specialty: mp.trainerSpecialty,
          bio: mp.trainerBio,
        });
      } else if (me?.trainer) {
        setTrainer(me.trainer);
      } else {
        setTrainer(null);
      }
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể tải ghi chú từ huấn luyện viên.", "Could not load coaching notes."),
      });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const counts = useMemo(
    () => ({
      all: notes.length,
      unread: notes.filter((n) => !n.acknowledgedAt).length,
      high: notes.filter((n) => n.priority === "HIGH").length,
    }),
    [notes]
  );

  const filteredNotes = useMemo(() => {
    if (filter === "UNREAD") return notes.filter((n) => !n.acknowledgedAt);
    if (filter === "HIGH") return notes.filter((n) => n.priority === "HIGH");
    return notes;
  }, [notes, filter]);

  useEffect(() => {
    setPage(0);
  }, [filter]);

  const pageCount = Math.max(1, Math.ceil(filteredNotes.length / PAGE_SIZE));
  const pagedNotes = filteredNotes.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleAcknowledge = async (id: number) => {
    setAckingId(id);
    setToast(null);
    try {
      const res = await apiRequest<CoachingNoteItem>(`/api/v1/coaching-notes/${id}/acknowledge`, {
        method: "PATCH",
      });
      const updated = res.data;
      setNotes((prev) =>
        prev.map((item) =>
          item.id === id
            ? updated ?? { ...item, acknowledgedAt: new Date().toISOString() }
            : item
        )
      );
      setToast({
        variant: "success",
        message: t("Đã xác nhận đã đọc ghi chú từ HLV.", "Coaching note acknowledged."),
      });
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể xác nhận ghi chú.", "Could not acknowledge note."),
      });
    } finally {
      setAckingId(null);
    }
  };

  const formatTimestamp = (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString(isEn ? "en-US" : "vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const shellRole = user?.role === "TRAINER" || user?.role === "ADMIN" ? user.role : "MEMBER";

  return (
    <AppShell
      role={shellRole}
      title={t("Kết nối HLV & Ghi chú", "Coach Inbox & Notes")}
      subtitle={t(
        "Theo dõi nhận xét kỹ thuật, điều chỉnh giáo án và thông báo trực tiếp từ PT phụ trách.",
        "Review technique cues, training adjustments, and direct notes from your assigned coach."
      )}
    >
      {toast && (
        <div style={{ marginBottom: 16 }}>
          <Toast variant={toast.variant} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="gymai-card"
        style={{
          padding: 22,
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          background:
            "linear-gradient(135deg, rgba(27, 67, 50, 0.08) 0%, rgba(184, 242, 44, 0.09) 100%)",
        }}
      >
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>
            {t("Huấn luyện viên phụ trách", "Assigned Coach")}
          </div>
          {trainer ? (
            <>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{trainer.fullName}</div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                {trainer.email ?? t("Sẵn sàng đồng hành qua ghi chú kỹ thuật", "Active via technique notes")}
                {trainer.specialty ? ` · ${trainer.specialty}` : ""}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 18, fontWeight: 600 }}>
                {t("Chưa phân công huấn luyện viên", "No coach assigned yet")}
              </div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                {t(
                  "Quản trị viên sẽ gán PT phụ trách để duyệt video kỹ thuật và gửi ghi chú tập luyện cho bạn.",
                  "An admin will assign a coach to review your form videos and send training notes."
                )}
              </div>
            </>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/member/video" className="gf-btn gf-btn--primary">
            {t("Gửi video kỹ thuật", "Analyze lift video")}
          </Link>
          <Link to="/member/body" className="gf-btn">
            {t("Cập nhật thể trạng", "Log body & readiness")}
          </Link>
          <Link to="/member/profile" className="gf-btn">
            {t("Lịch tập & Giáo án", "Schedule & plan")}
          </Link>
        </div>
      </motion.section>

      <SectionCard
        title={t("Hộp thư ghi chú từ HLV", "Coaching Notes Inbox")}
        subtitle={t(
          "Bấm \"Đã hiểu\" để xác nhận bạn đã xem hướng dẫn điều chỉnh kỹ thuật hoặc khối lượng.",
          "Click \"Acknowledge\" once you have reviewed your coach's form or load cue."
        )}
        actions={
          <StatusBadge tone={counts.unread > 0 ? "warn" : "ok"}>
            {counts.unread > 0
              ? t(`${counts.unread} chưa xác nhận`, `${counts.unread} unread`)
              : t("Đã xem hết", "All caught up")}
          </StatusBadge>
        }
      >
        <div style={{ marginBottom: 16 }}>
          <SegmentedTabs
            active={filter}
            onChange={setFilter}
            tabs={[
              { key: "ALL", label: `${t("Tất cả", "All")} (${counts.all})` },
              { key: "UNREAD", label: `${t("Chưa xác nhận", "Unread")} (${counts.unread})` },
              { key: "HIGH", label: `${t("Ưu tiên cao", "High Priority")} (${counts.high})` },
            ]}
          />
        </div>

        {loading ? (
          <p className="gf-card__sub">{t("Đang tải ghi chú huấn luyện...", "Loading coaching notes...")}</p>
        ) : pagedNotes.length === 0 ? (
          <EmptyState
            title={t("Chưa có ghi chú phù hợp", "No matching coaching notes")}
            description={t(
              "Khi PT duyệt video kỹ thuật hoặc gửi nhắc nhở tập luyện, ghi chú sẽ xuất hiện tại đây.",
              "Notes appear here whenever your coach reviews a lift or sends a training cue."
            )}
          />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {pagedNotes.map((note, idx) => (
              <motion.article
                key={note.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                className="gymai-card"
                style={{
                  padding: 16,
                  display: "grid",
                  gap: 10,
                  borderLeft:
                    note.priority === "HIGH" && !note.acknowledgedAt
                      ? "3px solid var(--status-danger, #dc2626)"
                      : undefined,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <StatusBadge tone={PRIORITY_TONE[note.priority] ?? "neutral"}>
                      {note.priority}
                    </StatusBadge>
                    {note.exerciseName && (
                      <StatusBadge tone="accent" dot={false}>
                        {note.exerciseName}
                      </StatusBadge>
                    )}
                    <strong style={{ fontSize: 14 }}>{note.trainerName}</strong>
                  </div>
                  <span className="tabular-nums" style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    {formatTimestamp(note.createdAt)}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55 }}>{note.content}</p>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    {note.acknowledgedAt
                      ? t(`Đã xác nhận lúc ${formatTimestamp(note.acknowledgedAt)}`, `Acknowledged ${formatTimestamp(note.acknowledgedAt)}`)
                      : t("Cần xác nhận đã đọc", "Pending acknowledgement")}
                  </span>
                  {!note.acknowledgedAt && (
                    <button
                      type="button"
                      className="gf-btn gf-btn--sm gf-btn--primary"
                      disabled={ackingId === note.id}
                      onClick={() => void handleAcknowledge(note.id)}
                    >
                      {ackingId === note.id
                        ? t("Đang xác nhận...", "Saving...")
                        : t("Đã hiểu", "Acknowledge")}
                    </button>
                  )}
                </div>
              </motion.article>
            ))}

            <div style={{ marginTop: 6, display: "flex", justifyContent: "center" }}>
              <MorphingPageDots total={pageCount} activeIndex={page} onChange={setPage} />
            </div>
          </div>
        )}
      </SectionCard>
    </AppShell>
  );
}
