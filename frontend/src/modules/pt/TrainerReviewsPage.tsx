import { TrainerPoseCompareCard } from "../review/TrainerPoseCompareCard";
import { useEffect, useMemo, useState } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { SkeletonReplay } from "../../shared/components/SkeletonReplay";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { BorderBeam } from "../../shared/ui/BorderBeam";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import type { FrameKeypoints, RepResultItem } from "../video/videoApi";
import { EXERCISE_LABELS } from "../workout/workoutApi";
import { ptApi, type PtRepResultDto, type PtVideoReviewItem, type VideoReviewStatus } from "./ptApi";

type ReviewsTab = "QUEUE" | "COMPARE";

function reviewLabel(item: PtVideoReviewItem): string {
  return item.exerciseNameVi ?? EXERCISE_LABELS[item.exercise] ?? item.exercise;
}

function toReplayFrames(item: PtVideoReviewItem): FrameKeypoints[] {
  return (item.frames ?? []).map((f) => ({
    frameIndex: f.frameIndex,
    keypoints: (f.keypoints ?? []).map((kp) => ({
      index: kp.index,
      name: kp.name,
      x: kp.x,
      y: kp.y,
      visibility: kp.visibility ?? undefined,
    })),
  }));
}

function toReplayRep(rep: PtRepResultDto | null): RepResultItem | null {
  if (!rep) return null;
  return {
    repIndex: rep.repIndex,
    depthOk: rep.depthOk,
    kneeValgus: rep.kneeValgus,
    backRounding: rep.backRounding,
    asymmetry: rep.asymmetry,
    durationMs: rep.durationMs,
    isSlow: rep.isSlow,
    aiFlagged: rep.aiFlagged,
    peakFrameIndex: rep.peakFrameIndex,
    summaryVi: rep.summaryVi,
    faults: rep.faults,
  };
}

function buildInitialFaultChecklist(item: PtVideoReviewItem | null): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  if (!item) return map;
  for (const rep of item.reps) {
    for (const fault of rep.faults ?? []) {
      map[`${item.id}:${rep.repIndex}:${fault.errorType}`] = true;
    }
  }
  return map;
}

export function buildChecklistNoteText(
  item: PtVideoReviewItem,
  checkedFaults: Record<string, boolean>,
  isEn: boolean
): string {
  const lines: string[] = [];
  for (const rep of item.reps) {
    for (const fault of rep.faults ?? []) {
      const key = `${item.id}:${rep.repIndex}:${fault.errorType}`;
      if (checkedFaults[key] ?? true) {
        if (isEn) {
          lines.push(`Rep #${rep.repIndex} (${fault.errorType}): ${fault.fixVi ?? "Refine form and control."}`);
        } else {
          lines.push(`Rep #${rep.repIndex} (${fault.nameVi}): ${fault.fixVi ?? "Kiểm soát lại kỹ thuật."}`);
        }
      }
    }
  }
  return lines.join("\n");
}

export function TrainerReviewsPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<ReviewsTab>("QUEUE");
  const [reviews, setReviews] = useState<PtVideoReviewItem[]>([]);
  const [filter, setFilter] = useState<"ALL" | VideoReviewStatus>("ALL");
  const [queuePage, setQueuePage] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedRepIndex, setSelectedRepIndex] = useState<number | null>(null);
  const [activeFrame, setActiveFrame] = useState<number>(0);
  const [checkedFaults, setCheckedFaults] = useState<Record<string, boolean>>({});
  const [feedbackNote, setFeedbackNote] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const selectSession = (item: PtVideoReviewItem) => {
    setSelectedId(item.id);
    setFeedbackNote(item.finalFeedback ?? item.aiFeedback ?? "");
    const firstFlagged = item.reps.find((r) => r.aiFlagged) ?? item.reps[0] ?? null;
    setSelectedRepIndex(firstFlagged ? firstFlagged.repIndex : null);
    setActiveFrame(firstFlagged ? firstFlagged.peakFrameIndex : 0);
    setCheckedFaults((prev) => ({ ...buildInitialFaultChecklist(item), ...prev }));
  };

  useEffect(() => {
    setLoading(true);
    ptApi.listReviews()
      .then((res) => {
        const list = res.data ?? [];
        setReviews(list);
        if (list.length > 0) {
          selectSession(list[0]);
        }
      })
      .catch((err) => {
        setToast({ variant: "error", message: err instanceof ApiError ? err.message : t("Không thể tải danh sách bài tập.", "Could not load video review queue.") });
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleReviews = filter === "ALL" ? reviews : reviews.filter((item) => item.status === filter);
  const activeItem = visibleReviews.find((r) => r.id === selectedId) ?? visibleReviews[0] ?? null;
  const adaptedFrames = useMemo(() => (activeItem ? toReplayFrames(activeItem) : []), [activeItem]);
  const selectedRepDto = useMemo(
    () => activeItem?.reps.find((r) => r.repIndex === selectedRepIndex) ?? null,
    [activeItem, selectedRepIndex]
  );
  const selectedReplayRep = useMemo(() => toReplayRep(selectedRepDto), [selectedRepDto]);

  const jumpToRep = (rep: PtRepResultDto) => {
    setSelectedRepIndex(rep.repIndex);
    setActiveFrame(Math.max(0, rep.peakFrameIndex));
  };

  const handleDecision = async (decision: "APPROVED" | "REVISED" | "REJECTED") => {
    if (!activeItem) return;
    setSubmitting(true);
    try {
      const res = await ptApi.submitReview(activeItem.id, decision, feedbackNote);
      if (res.data) {
        setReviews((prev) => prev.map((r) => (r.id === activeItem.id ? res.data! : r)));
        const highNoteHint =
          decision === "REVISED" || decision === "REJECTED"
            ? t(" Đã tự động gửi Coaching Note ưu tiên HIGH cho hội viên.", " Auto-sent a HIGH priority Coaching Note to the member.")
            : "";
        setToast({
          variant: "success",
          message:
            t(`Đã cập nhật trạng thái phiên #${activeItem.id} thành ${decision}.`, `Updated session #${activeItem.id} status to ${decision}.`) +
            highNoteHint,
        });
      }
    } catch (err) {
      setToast({ variant: "error", message: err instanceof ApiError ? err.message : t("Không thể gửi kết quả duyệt.", "Could not submit review decision.") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      role="TRAINER"
      title={t("Duyệt kỹ thuật bài tập", "Exercise Form Review")}
      subtitle={t(
        "Workbench 2 cột: phát lại 3D/2D nhảy thẳng tới frame lỗi từng nhịp, đối chiếu checklist AI và gửi quyết định.",
        "2-column Workbench: 3D/2D replay with direct fault-frame jump, AI checklist, and review decision."
      )}
    >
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
                    onClick={() => {
                      setFilter(st);
                      setQueuePage(0);
                    }}
                  >
                    {st === "ALL" ? t("Tất cả", "All") : st}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>{t("Đang tải hàng chờ duyệt...", "Loading review queue...")}</p>
            ) : !activeItem ? (
              <div className="gymai-card"><div className="gymai-auth-notice">{t("Không có phiên bài tập nào trong bộ lọc này.", "No video sessions in this filter.")}</div></div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Compact session selector strip */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 10 }}>
                    {visibleReviews
                      .slice(queuePage * 4, queuePage * 4 + 4)
                      .map((item) => {
                        const isSelected = item.id === activeItem.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectSession(item)}
                            style={{
                              textAlign: "left",
                              padding: "12px 14px",
                              borderRadius: 12,
                              background: isSelected ? "var(--bg-demo-box)" : "var(--bg-card)",
                              border: isSelected ? "1px solid var(--brand-orange)" : "1px solid var(--border-subtle)",
                              color: "var(--text-primary)",
                              cursor: "pointer",
                              display: "flex",
                              flexDirection: "column",
                              gap: 4,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                              <strong style={{ fontSize: 13 }}>#{item.id} · {item.memberName}</strong>
                              <span className={`gymai-chip gymai-chip--${item.status === "PENDING_REVIEW" ? "warning" : item.status === "REJECTED" ? "danger" : "success"}`}>
                                {item.status}
                              </span>
                            </div>
                            <div style={{ fontSize: 12, color: "var(--text-secondary)" }} className="tabular-nums">
                              {reviewLabel(item)} · {item.repCount} rep
                            </div>
                          </button>
                        );
                      })}
                  </div>
                  {visibleReviews.length > 4 && (
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <MorphingPageDots
                        total={Math.max(1, Math.ceil(visibleReviews.length / 4))}
                        activeIndex={Math.min(queuePage, Math.max(0, Math.ceil(visibleReviews.length / 4) - 1))}
                        onChange={setQueuePage}
                        ariaLabel={t("Phân trang hàng chờ duyệt", "Review queue pagination")}
                      />
                    </div>
                  )}
                </div>

                {/* 2-Column Workbench */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
                    gap: 18,
                    alignItems: "start",
                  }}
                >
                  {/* Left column: 3D/2D Replay + Fault-Frame Jump Bar */}
                  <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--brand-orange)" }}>
                          {t("PHIÊN", "SESSION")} #{activeItem.id} · {activeItem.memberName}
                        </div>
                        <h2 style={{ margin: "2px 0 0", fontSize: 18, fontWeight: 600 }}>
                          {reviewLabel(activeItem)} · <span className="tabular-nums">{activeItem.repCount}</span> rep
                        </h2>
                      </div>
                      <span className="gymai-chip gymai-chip--info tabular-nums">
                        {t("Frame hiện tại:", "Current frame:")} #{activeFrame}
                      </span>
                    </div>

                    <SkeletonReplay
                      frames={adaptedFrames}
                      fps={activeItem.fps}
                      exercise={activeItem.exercise}
                      activeFrame={activeFrame}
                      onFrameChange={setActiveFrame}
                      selectedRep={selectedReplayRep}
                    />

                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <strong style={{ fontSize: 13 }}>
                        {t("Nhảy thẳng tới frame lỗi của từng rep:", "Jump directly to rep fault frame:")}
                      </strong>
                      {activeItem.reps.length === 0 ? (
                        <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                          {t("Không có dữ liệu rep.", "No rep data available.")}
                        </p>
                      ) : (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                          {activeItem.reps.map((rep) => {
                            const isActiveRep = selectedRepIndex === rep.repIndex;
                            return (
                              <Button
                                key={rep.repIndex}
                                type="button"
                                size="sm"
                                variant={isActiveRep ? "primary" : rep.aiFlagged ? "danger" : "secondary"}
                                onClick={() => jumpToRep(rep)}
                              >
                                <span className="tabular-nums">
                                  Rep #{rep.repIndex} · F#{rep.peakFrameIndex}
                                  {rep.aiFlagged ? ` (${t("Lỗi", "Fault")})` : ""}
                                </span>
                              </Button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Right column: AI Fault Checklist + Notes + Decision */}
                  <BorderBeam radius={14}>
                    <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      <div className="gymai-auth-notice">
                        <strong>{t("Tóm tắt Rule Engine / AI:", "Rule Engine / AI Summary:")}</strong>
                        <p style={{ margin: "6px 0 0" }}>{activeItem.aiFeedback ?? t("Chưa có nhận xét AI.", "No AI feedback yet.")}</p>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <strong style={{ fontSize: 13 }}>
                          {t("Checklist lỗi AI theo từng nhịp (Rep):", "Per-Rep AI Fault Checklist:")}
                        </strong>
                        {activeItem.reps.map((rep) => (
                          <div
                            key={rep.repIndex}
                            style={{
                              padding: "10px 12px",
                              borderRadius: 10,
                              background: "var(--bg-surface)",
                              border: selectedRepIndex === rep.repIndex ? "1px solid var(--brand-orange)" : "1px solid var(--border-subtle)",
                              fontSize: 13,
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <span>{rep.summaryVi}</span>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                <span className={`gymai-chip gymai-chip--${rep.aiFlagged ? "warning" : "success"}`}>
                                  {rep.aiFlagged ? t("Cần lưu ý", "Flagged") : t("Đạt chuẩn", "Clean")}
                                </span>
                                <Button type="button" size="sm" variant="secondary" onClick={() => jumpToRep(rep)}>
                                  {t(`Nhảy F#${rep.peakFrameIndex}`, `Jump F#${rep.peakFrameIndex}`)}
                                </Button>
                              </div>
                            </div>

                            {(rep.faults ?? []).map((fault) => {
                              const checkKey = `${activeItem.id}:${rep.repIndex}:${fault.errorType}`;
                              const checked = checkedFaults[checkKey] ?? true;
                              return (
                                <label
                                  key={fault.errorType}
                                  style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: 8,
                                    fontSize: 12,
                                    color: "var(--text-secondary)",
                                    cursor: "pointer",
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      setCheckedFaults((prev) => ({ ...prev, [checkKey]: e.target.checked }))
                                    }
                                    style={{ marginTop: 2 }}
                                  />
                                  <span className="tabular-nums">
                                    <strong style={{ color: "var(--text-primary)" }}>{fault.nameVi}</strong>:{" "}
                                    {t("đo", "measured")}{" "}
                                    {fault.unit === "ms" && fault.measuredValue != null
                                      ? `${(fault.measuredValue / 1000).toFixed(1).replace(".", ",")}s`
                                      : `${fault.measuredValue ?? "—"}${fault.unit === "°" ? "°" : ` ${fault.unit ?? ""}`}`}
                                    , {t("ngưỡng", "threshold")}{" "}
                                    {fault.unit === "ms" && fault.thresholdValue != null
                                      ? `${(fault.thresholdValue / 1000).toFixed(1).replace(".", ",")}s`
                                      : `${fault.thresholdValue ?? "—"}${fault.unit === "°" ? "°" : ` ${fault.unit ?? ""}`}`}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        ))}
                      </div>

                      <div className="gymai-field">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                          <label htmlFor="pt-final-feedback" className="gymai-label" style={{ marginBottom: 0 }}>
                            {t(
                              "Ghi chú chuyên môn của Huấn luyện viên (bắt buộc nếu Chỉnh sửa hoặc Từ chối)",
                              "Trainer Clinical Notes (required for Revise or Reject)"
                            )}
                          </label>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              const generated = buildChecklistNoteText(activeItem, checkedFaults, isEn);
                              if (generated) setFeedbackNote(generated);
                            }}
                          >
                            {t("Chèn gợi ý từ checklist", "Insert cues from checklist")}
                          </Button>
                        </div>
                        <textarea
                          id="pt-final-feedback"
                          rows={3}
                          className="gymai-input"
                          value={feedbackNote}
                          onChange={(e) => setFeedbackNote(e.target.value)}
                          placeholder={t("Nhập hướng dẫn chỉnh kỹ thuật hoặc lý do yêu cầu quay lại...", "Enter coaching cues or reason for re-recording...")}
                        />
                        <span style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                          {t(
                            "Lưu ý: Chọn REVISED hoặc REJECTED sẽ tự động tạo Coaching Note ưu tiên HIGH gửi tới hội viên.",
                            "Note: Selecting REVISED or REJECTED automatically sends a HIGH-priority Coaching Note to the member."
                          )}
                        </span>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <Button type="button" variant="primary" size="md" loading={submitting} onClick={() => void handleDecision("APPROVED")}>
                          {t("✓ Xác nhận đạt (APPROVED)", "✓ Approve (APPROVED)")}
                        </Button>
                        <Button type="button" variant="secondary" size="md" loading={submitting} onClick={() => void handleDecision("REVISED")}>
                          {t("✎ Chỉnh góp ý (REVISED)", "✎ Revise Feedback (REVISED)")}
                        </Button>
                        <Button type="button" variant="danger" size="md" loading={submitting} onClick={() => void handleDecision("REJECTED")}>
                          {t("✕ Từ chối (REJECTED)", "✕ Reject (REJECTED)")}
                        </Button>
                      </div>
                    </section>
                  </BorderBeam>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
