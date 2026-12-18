import { TrainerPoseCompareCard } from "../review/TrainerPoseCompareCard";
import { useEffect, useState } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { EXERCISE_LABELS } from "../workout/workoutApi";
import { ptApi, type PtVideoReviewItem, type VideoReviewStatus } from "./ptApi";
import { PtSkeletonCanvas } from "./PtSkeletonCanvas";

type ReviewsTab = "QUEUE" | "COMPARE";

function reviewLabel(item: PtVideoReviewItem): string {
  return item.exerciseNameVi ?? EXERCISE_LABELS[item.exercise] ?? item.exercise;
}

export function TrainerReviewsPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<ReviewsTab>("QUEUE");
  const [reviews, setReviews] = useState<PtVideoReviewItem[]>([]);
  const [filter, setFilter] = useState<"ALL" | VideoReviewStatus>("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [feedbackNote, setFeedbackNote] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    ptApi.listReviews()
      .then((res) => {
        const list = res.data ?? [];
        setReviews(list);
        if (list.length > 0) {
          setSelectedId(list[0].id);
          setFeedbackNote(list[0].finalFeedback ?? list[0].aiFeedback ?? "");
        }
      })
      .catch((err) => {
        setToast({ variant: "error", message: err instanceof ApiError ? err.message : "Không thể tải danh sách bài tập." });
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleReviews = filter === "ALL" ? reviews : reviews.filter((item) => item.status === filter);
  const activeItem = visibleReviews.find((r) => r.id === selectedId) ?? visibleReviews[0] ?? null;

  const handleDecision = async (decision: "APPROVED" | "REVISED" | "REJECTED") => {
    if (!activeItem) return;
    setSubmitting(true);
    try {
      const res = await ptApi.submitReview(activeItem.id, decision, feedbackNote);
      if (res.data) {
        setReviews((prev) => prev.map((r) => (r.id === activeItem.id ? res.data! : r)));
        setToast({ variant: "success", message: `Đã cập nhật trạng thái phiên #${activeItem.id} thành ${decision}.` });
      }
    } catch (err) {
      setToast({ variant: "error", message: err instanceof ApiError ? err.message : "Không thể gửi kết quả duyệt." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell role="TRAINER" title="Duyệt kỹ thuật bài tập" subtitle="Xem lại khung xương 2D từng nhịp tập, đối chiếu kết quả Rule Engine và xác nhận, chỉnh góp ý hoặc từ chối.">
      {toast && <div style={{ marginBottom: 18 }}><Toast variant={toast.variant} message={toast.message} onClose={() => setToast(null)} /></div>}

      <div className="gf-workspace">
        <SegmentedTabs
          active={pageTab}
          onChange={setPageTab}
          tabs={[
            {
              key: "QUEUE",
              label: isEn ? "Review Queue" : "Hàng chờ duyệt",
              badge: reviews.filter((r) => r.status === "PENDING_REVIEW").length || undefined,
            },
            {
              key: "COMPARE",
              label: isEn ? "Compare 2 Sessions" : "So sánh 2 buổi tập",
            },
          ]}
        />

        {pageTab === "COMPARE" ? (
          <TrainerPoseCompareCard />
        ) : (
          <>
            <div style={{ marginBottom: 4 }}>
              <div className="gymai-segmented" role="tablist">
          {(["ALL", "PENDING_REVIEW", "APPROVED", "REVISED", "REJECTED"] as const).map((st) => (
            <button
              key={st} type="button" role="tab" aria-selected={filter === st}
              className={`gymai-segmented__btn ${filter === st ? "gymai-segmented__btn--active" : ""}`}
              onClick={() => setFilter(st)}
            >
              {st === "ALL" ? "Tất cả" : st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>Đang tải hàng chờ duyệt...</p>
      ) : !activeItem ? (
        <div className="gymai-card"><div className="gymai-auth-notice">Không có phiên bài tập nào trong bộ lọc này.</div></div>
      ) : (
        <div className="gymai-posture-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {visibleReviews.map((item) => {
              const isSelected = item.id === activeItem.id;
              return (
                <button
                  key={item.id} type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setFeedbackNote(item.finalFeedback ?? item.aiFeedback ?? "");
                  }}
                  style={{
                    textAlign: "left", padding: 16, borderRadius: 12,
                    background: isSelected ? "var(--bg-demo-box)" : "var(--bg-card)",
                    border: isSelected ? "1px solid var(--brand-orange)" : "1px solid var(--border-subtle)",
                    color: "var(--text-primary)", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong>{item.memberName}</strong>
                    <span className={`gymai-chip gymai-chip--${item.status === "PENDING_REVIEW" ? "warning" : item.status === "REJECTED" ? "danger" : "success"}`}>
                      {item.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                    {reviewLabel(item)} · {item.repCount} rep
                  </div>
                </button>
              );
            })}
          </div>

          <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--brand-orange)", marginBottom: 4 }}>
                PHIÊN #{activeItem.id} · {activeItem.memberName} ({activeItem.memberEmail})
              </div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                {reviewLabel(activeItem)} · {activeItem.repCount} rep
              </h2>
            </div>

            <PtSkeletonCanvas frames={activeItem.frames} fps={activeItem.fps} label={`Khung xương 2D · ${activeItem.memberName}`} />

            <div className="gymai-auth-notice">
              <strong>Tóm tắt Rule Engine / AI:</strong>
              <p style={{ margin: "6px 0 0" }}>{activeItem.aiFeedback ?? "Chưa có nhận xét AI."}</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <strong style={{ fontSize: 13 }}>Chi tiết từng nhịp (Rep):</strong>
              {activeItem.reps.map((rep) => (
                <div
                  key={rep.repIndex}
                  style={{
                    padding: "10px 12px", borderRadius: 10, background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)", fontSize: 13,
                    display: "flex", flexDirection: "column", gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span>{rep.summaryVi}</span>
                    <span className={`gymai-chip gymai-chip--${rep.aiFlagged ? "warning" : "success"}`}>
                      {rep.aiFlagged ? "Cần lưu ý" : "Đạt chuẩn"}
                    </span>
                  </div>
                  {(rep.faults ?? []).map((fault) => (
                    <span key={fault.errorType} style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {fault.nameVi}: đo {fault.unit === "ms" && fault.measuredValue != null ? `${(fault.measuredValue / 1000).toFixed(1).replace(".", ",")}s` : `${fault.measuredValue ?? "—"}${fault.unit === "°" ? "°" : ` ${fault.unit ?? ""}`}`}, ngưỡng{" "}
                      {fault.unit === "ms" && fault.thresholdValue != null ? `${(fault.thresholdValue / 1000).toFixed(1).replace(".", ",")}s` : `${fault.thresholdValue ?? "—"}${fault.unit === "°" ? "°" : ` ${fault.unit ?? ""}`}`}
                    </span>
                  ))}
                </div>
              ))}
            </div>

            <div className="gymai-field">
              <label htmlFor="pt-final-feedback" className="gymai-label">
                Ghi chú chuyên môn của Huấn luyện viên (bắt buộc nếu Chỉnh sửa hoặc Từ chối)
              </label>
              <textarea
                id="pt-final-feedback" rows={3} className="gymai-input"
                value={feedbackNote} onChange={(e) => setFeedbackNote(e.target.value)}
                placeholder="Nhập hướng dẫn chỉnh kỹ thuật hoặc lý do yêu cầu quay lại..."
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Button type="button" variant="primary" size="md" loading={submitting} onClick={() => void handleDecision("APPROVED")}>
                ✓ Xác nhận đạt (APPROVED)
              </Button>
              <Button type="button" variant="secondary" size="md" loading={submitting} onClick={() => void handleDecision("REVISED")}>
                ✎ Chỉnh góp ý (REVISED)
              </Button>
              <Button type="button" variant="danger" size="md" loading={submitting} onClick={() => void handleDecision("REJECTED")}>
                ✕ Từ chối (REJECTED)
              </Button>
            </div>
          </section>
        </div>
      )}
          </>
        )}
      </div>
    </AppShell>
  );
}
