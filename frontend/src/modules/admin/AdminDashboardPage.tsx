import { AdminAuditFilterCard } from "./AdminAuditFilterCard";
import { AdminAiTelemetryCard } from "./AdminKbPage";
import { AdminWorkspaceEnhancer } from "./AdminWorkspaceEnhancer";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { StatusChip, type StatusType } from "../../shared/components/StatusChip";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  SectionCard,
  SegmentedTabs,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import { EXERCISE_LABELS, type WorkoutExerciseCode } from "../workout/workoutApi";
import {
  filterDashboardVideos,
  type DashboardVideoFilterMode,
} from "./adminWorkflowHelpers";

type AdminDashTab = "OPERATIONS" | "AI_QUALITY" | "AUDIT";

interface ErrorAccuracyMetric {
  errorType: string;
  labelVi: string;
  evaluatedSamples: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  precisionPct: number;
  recallPct: number;
  f1Pct: number;
}

interface AdminVideoEvalItem {
  id: number;
  memberId: number;
  memberName: string;
  exercise: WorkoutExerciseCode;
  repCount: number;
  status: string;
  inEvalSet: boolean;
  aiPtDisagreed?: boolean;
  disagreementSource?: "PT_REVIEW" | "BLIND_EVAL" | null;
  createdAt: string;
}

interface AdminDashboardData {
  totalUsers: number;
  activeMembers: number;
  activeTrainers: number;
  totalVideoAnalyses: number;
  evalSetVideoCount: number;
  totalWorkoutSessions: number;
  accuracyMetrics: ErrorAccuracyMetric[];
  videos: AdminVideoEvalItem[];
}

export function AdminDashboardPage() {
  const { t } = useLocale();
  const [pageTab, setPageTab] = useState<AdminDashTab>("OPERATIONS");
  const [videoFilter, setVideoFilter] = useState<DashboardVideoFilterMode>("ALL");
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminDashboardData>("/api/v1/admin/dashboard");
      setData(res.data);
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể tải báo cáo hệ thống.", "Could not load system report."),
      });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const disagreedCount = useMemo(
    () => (data?.videos ?? []).filter((v) => v.aiPtDisagreed).length,
    [data?.videos]
  );

  const filteredVideos = useMemo(
    () => filterDashboardVideos(data?.videos ?? [], videoFilter),
    [data?.videos, videoFilter]
  );

  const handleToggleEvalSet = async (video: AdminVideoEvalItem) => {
    try {
      const res = await apiRequest<AdminVideoEvalItem>(`/api/v1/admin/videos/${video.id}/eval-set`, {
        method: "PATCH",
        body: JSON.stringify({ inEvalSet: !video.inEvalSet }),
      });
      if (res.data) {
        setToast({
          variant: "success",
          message: res.data.inEvalSet
            ? t(
                `Đã đưa video #${video.id} vào tập đánh giá AI.`,
                `Added video #${video.id} to AI Eval Set.`
              )
            : t(
                `Đã gỡ video #${video.id} khỏi tập đánh giá AI.`,
                `Removed video #${video.id} from AI Eval Set.`
              ),
        });
        await loadDashboard();
      }
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể cập nhật trạng thái tập đánh giá.", "Could not update Eval Set status."),
      });
    }
  };

  return (
    <AppShell
      role="ADMIN"
      title={t("Báo cáo hệ thống & Độ chính xác AI", "System Overview & AI Accuracy")}
      subtitle={t(
        "Theo dõi vận hành tài khoản, chất lượng AI ↔ PT và nhật ký kiểm toán hệ thống.",
        "Monitor account operations, AI ↔ PT quality & telemetry, and system audit logs."
      )}
    >
      {toast && (
        <div style={{ marginBottom: 18 }}>
          <Toast variant={toast.variant} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      <div className="gf-workspace">
        <SegmentedTabs
          active={pageTab}
          onChange={setPageTab}
          tabs={[
            {
              key: "OPERATIONS",
              label: t("Vận hành & Tài khoản", "Operations & Accounts"),
            },
            {
              key: "AI_QUALITY",
              label: t("Chất lượng AI & Telemetry", "AI Quality & Telemetry"),
              badge: disagreedCount || undefined,
            },
            {
              key: "AUDIT",
              label: "Audit Explorer",
            },
          ]}
        />

        {pageTab === "AUDIT" ? (
          <AdminAuditFilterCard />
        ) : loading || !data ? (
          <p className="gf-card__sub">{t("Đang tải báo cáo...", "Loading report...")}</p>
        ) : pageTab === "OPERATIONS" ? (
          <div className="gf-workspace">
            <div className="gf-bento-grid">
              <StatTile
                label={t("Tài khoản hoạt động", "Active Accounts")}
                value={data.totalUsers}
                hint={`${data.activeMembers} ${t("Hội viên", "Members")} · ${data.activeTrainers} PT`}
                tone="accent"
              />
              <StatTile
                label={t("Phiên phân tích Video", "Video Analyses")}
                value={data.totalVideoAnalyses}
                hint={`${data.evalSetVideoCount} ${t("trong Eval Set", "in Eval Set")}`}
              />
              <StatTile
                label={t("Nhật ký tập luyện", "Workout Sessions")}
                value={data.totalWorkoutSessions}
                hint={t("Tổng buổi tập toàn hệ thống", "Total logged sessions")}
                tone="ok"
              />
            </div>

            <AdminWorkspaceEnhancer />
          </div>
        ) : (
          <div className="gf-workspace">
            <AdminAiTelemetryCard />

            <SectionCard
              title={t(
                "Độ chính xác Rule Engine theo từng loại lỗi (Precision / Recall)",
                "Rule Engine Accuracy (Precision / Recall)"
              )}
              subtitle={t(
                "Nhãn chuẩn được tổng hợp theo nguyên tắc đa số từ các Huấn luyện viên gắn nhãn ẩn danh.",
                "Ground truth is aggregated by majority vote from blind trainer labeling."
              )}
            >
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{t("Loại lỗi kỹ thuật", "Fault Type")}</th>
                      <th>{t("Số mẫu đã gắn nhãn", "Labeled Samples")}</th>
                      <th>TP / FP / FN</th>
                      <th>Precision</th>
                      <th>Recall</th>
                      <th>F1-Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.accuracyMetrics.map((m) => (
                      <tr key={m.errorType}>
                        <td style={{ fontWeight: 600 }}>{m.labelVi}</td>
                        <td className="tabular-nums">{m.evaluatedSamples}</td>
                        <td className="tabular-nums">
                          {m.truePositives} / {m.falsePositives} / {m.falseNegatives}
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--gf-ok)" }}>
                          {m.precisionPct}%
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--status-info)" }}>
                          {m.recallPct}%
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--gf-accent)" }}>
                          {m.f1Pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            <SectionCard
              title={t("Tập video đánh giá AI (Eval Set) & Bất đồng AI↔PT", "AI Evaluation Set & AI↔PT Disagreements")}
              subtitle={t(
                "Lọc nhanh các video có kết quả AI lệch với PT (đã sửa/từ chối hoặc lệch nhãn ẩn danh) để đưa vào Eval Set.",
                "Quickly filter videos where AI disagreed with PT review or blind consensus to add into the Eval Set."
              )}
              actions={
                <div className="gf-inline-row">
                  <button
                    type="button"
                    className={`gf-btn gf-btn--sm ${videoFilter === "ALL" ? "gf-btn--primary" : ""}`}
                    onClick={() => setVideoFilter("ALL")}
                  >
                    {t("Tất cả", "All")} ({data.videos.length})
                  </button>
                  <button
                    type="button"
                    className={`gf-btn gf-btn--sm ${videoFilter === "DISAGREED" ? "gf-btn--primary" : ""}`}
                    onClick={() => setVideoFilter("DISAGREED")}
                  >
                    {t("Bất đồng AI↔PT", "AI↔PT Disagreements")} ({disagreedCount})
                  </button>
                  <button
                    type="button"
                    className={`gf-btn gf-btn--sm ${videoFilter === "IN_EVAL" ? "gf-btn--primary" : ""}`}
                    onClick={() => setVideoFilter("IN_EVAL")}
                  >
                    {t("Trong Eval Set", "In Eval Set")} ({data.evalSetVideoCount})
                  </button>
                </div>
              }
            >
              {filteredVideos.length === 0 ? (
                <div className="gymai-auth-notice">
                  {t("Không có video nào khớp bộ lọc hiện tại.", "No videos match the current filter.")}
                </div>
              ) : (
                <div className="gymai-table-wrap">
                  <table className="gymai-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>{t("Hội viên", "Member")}</th>
                        <th>{t("Bài tập", "Exercise")}</th>
                        <th>{t("Số rep", "Reps")}</th>
                        <th>{t("Trạng thái duyệt", "Review Status")}</th>
                        <th>{t("Tín hiệu AI↔PT", "AI↔PT Signal")}</th>
                        <th>{t("Tập đánh giá", "Eval Set")}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredVideos.map((v) => (
                        <tr key={v.id}>
                          <td className="tabular-nums">#{v.id}</td>
                          <td style={{ fontWeight: 600 }}>{v.memberName}</td>
                          <td>{EXERCISE_LABELS[v.exercise] ?? v.exercise}</td>
                          <td className="tabular-nums">{v.repCount}</td>
                          <td>
                            <StatusChip status={v.status as StatusType} />
                          </td>
                          <td>
                            {v.aiPtDisagreed ? (
                              <StatusBadge tone="warn">
                                {v.disagreementSource === "BLIND_EVAL"
                                  ? t("Lệch nhãn ẩn danh", "Blind Consensus Diff")
                                  : t("PT chỉnh / từ chối", "PT Revised / Rejected")}
                              </StatusBadge>
                            ) : (
                              <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
                                {t("Đồng thuận", "Aligned")}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className={`gymai-chip gymai-chip--${v.inEvalSet ? "success" : "info"}`}>
                              {v.inEvalSet
                                ? t("Đang trong Eval Set", "In Eval Set")
                                : t("Ngoài Eval Set", "Outside Eval Set")}
                            </span>
                          </td>
                          <td>
                            <Button
                              type="button"
                              variant={v.inEvalSet ? "secondary" : "primary"}
                              size="sm"
                              onClick={() => void handleToggleEvalSet(v)}
                            >
                              {v.inEvalSet
                                ? t("Gỡ khỏi Eval Set", "Remove from Eval Set")
                                : t("Đưa vào Eval Set", "Add to Eval Set")}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          </div>
        )}
      </div>
    </AppShell>
  );
}
