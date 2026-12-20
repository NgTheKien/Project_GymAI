import { AdminAuditFilterCard } from "./AdminAuditFilterCard";
import { AdminAiTelemetryCard } from "./AdminKbPage";
import { AdminWorkspaceEnhancer } from "./AdminWorkspaceEnhancer";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { StatusChip, type StatusType } from "../../shared/components/StatusChip";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SectionCard, SegmentedTabs, StatTile } from "../../shared/ui/GymFlowPrimitives";
import { EXERCISE_LABELS, type WorkoutExerciseCode } from "../workout/workoutApi";

type AdminDashTab = "OVERVIEW" | "EVAL_SET" | "AUDIT";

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
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<AdminDashTab>("OVERVIEW");
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminDashboardData>("/api/v1/admin/dashboard");
      setData(res.data);
    } catch (err) {
      setToast({ variant: "error", message: err instanceof ApiError ? err.message : "Không thể tải báo cáo hệ thống." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const handleToggleEvalSet = async (video: AdminVideoEvalItem) => {
    try {
      const res = await apiRequest<AdminVideoEvalItem>(`/api/v1/admin/videos/${video.id}/eval-set`, {
        method: "PATCH",
        body: JSON.stringify({ inEvalSet: !video.inEvalSet }),
      });
      if (res.data) {
        setToast({
          variant: "success",
          message: `Đã ${res.data.inEvalSet ? "đưa" : "gỡ"} video #${video.id} ${res.data.inEvalSet ? "vào" : "khỏi"} tập đánh giá AI.`,
        });
        await loadDashboard();
      }
    } catch (err) {
      setToast({ variant: "error", message: err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái tập đánh giá." });
    }
  };

  return (
    <AppShell
      role="ADMIN"
      title={isEn ? "System Overview & AI Accuracy" : "Báo cáo hệ thống & Độ chính xác AI"}
      subtitle={
        isEn
          ? "Monitor Precision / Recall from trainer blind consensus, AI telemetry, and system audit logs."
          : "Theo dõi chỉ số Precision / Recall từ nhãn chuẩn đa số của HLV, hiệu năng AI và nhật ký kiểm toán."
      }
    >
      {toast && <div style={{ marginBottom: 18 }}><Toast variant={toast.variant} message={toast.message} onClose={() => setToast(null)} /></div>}
      <div className="gf-workspace">
        <SegmentedTabs
          active={pageTab}
          onChange={setPageTab}
          tabs={[
            { key: "OVERVIEW", label: isEn ? "Overview & AI Accuracy" : "Tổng quan & Độ chính xác AI" },
            {
              key: "EVAL_SET",
              label: isEn ? "Eval Set Videos" : "Tập video Eval Set",
              badge: data?.evalSetVideoCount || undefined,
            },
            { key: "AUDIT", label: isEn ? "System Audit" : "Nhật ký kiểm toán" },
          ]}
        />

        {pageTab === "AUDIT" ? (
          <AdminAuditFilterCard />
        ) : loading || !data ? (
          <p className="gf-card__sub">{isEn ? "Loading report..." : "Đang tải báo cáo..."}</p>
        ) : pageTab === "OVERVIEW" ? (
          <div className="gf-workspace">
            <div className="gf-fernly-strip">
              <StatTile
                label={isEn ? "Active Accounts" : "Tài khoản hoạt động"}
                value={data.totalUsers}
                hint={`${data.activeMembers} ${isEn ? "Members" : "Hội viên"} · ${data.activeTrainers} PT`}
                tone="accent"
              />
              <StatTile
                label={isEn ? "Video Analyses" : "Phiên phân tích Video"}
                value={data.totalVideoAnalyses}
                hint={`${data.evalSetVideoCount} ${isEn ? "in Eval Set" : "trong Eval Set"}`}
              />
              <StatTile
                label={isEn ? "Workout Sessions" : "Nhật ký tập luyện"}
                value={data.totalWorkoutSessions}
                hint={isEn ? "Total logged sessions" : "Tổng buổi tập toàn hệ thống"}
                tone="ok"
              />
            </div>

            <AdminWorkspaceEnhancer />

            <AdminAiTelemetryCard />

            <SectionCard
              title={isEn ? "Rule Engine Accuracy (Precision / Recall)" : "Độ chính xác Rule Engine theo từng loại lỗi (Precision / Recall)"}
              subtitle={
                isEn
                  ? "Ground truth is aggregated by majority vote from blind trainer labeling."
                  : "Nhãn chuẩn được tổng hợp theo nguyên tắc đa số từ các Huấn luyện viên gắn nhãn ẩn danh."
              }
            >
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{isEn ? "Fault Type" : "Loại lỗi kỹ thuật"}</th>
                      <th>{isEn ? "Labeled Samples" : "Số mẫu đã gắn nhãn"}</th>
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
                        <td className="tabular-nums">{m.truePositives} / {m.falsePositives} / {m.falseNegatives}</td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--gf-ok)" }}>{m.precisionPct}%</td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--status-info)" }}>{m.recallPct}%</td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--gf-accent)" }}>{m.f1Pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </div>
        ) : (
          <SectionCard title={isEn ? "AI Evaluation Video Set" : "Quản lý tập video đánh giá AI"}>
            {data.videos.length === 0 ? (
              <div className="gymai-auth-notice">Chưa có video nào trong hệ thống.</div>
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Hội viên</th>
                      <th>Bài tập</th>
                      <th>Số rep</th>
                      <th>Trạng thái duyệt</th>
                      <th>Tập đánh giá</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.videos.map((v) => (
                      <tr key={v.id}>
                        <td className="tabular-nums">#{v.id}</td>
                        <td style={{ fontWeight: 600 }}>{v.memberName}</td>
                        <td>{EXERCISE_LABELS[v.exercise] ?? v.exercise}</td>
                        <td className="tabular-nums">{v.repCount}</td>
                        <td><StatusChip status={v.status as StatusType} /></td>
                        <td>
                          <span className={`gymai-chip gymai-chip--${v.inEvalSet ? "success" : "info"}`}>
                            {v.inEvalSet ? "Đang trong Eval Set" : "Ngoài Eval Set"}
                          </span>
                        </td>
                        <td>
                          <Button type="button" variant={v.inEvalSet ? "secondary" : "primary"} size="sm" onClick={() => void handleToggleEvalSet(v)}>
                            {v.inEvalSet ? "Gỡ khỏi Eval Set" : "Đưa vào Eval Set"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        )}
      </div>
    </AppShell>
  );
}
