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
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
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
    <AppShell role="ADMIN" title="Báo cáo hệ thống & Độ chính xác AI" subtitle="Theo dõi chỉ số Precision / Recall dựa trên nhãn chuẩn đa số từ đội ngũ Huấn luyện viên và quản lý tập mẫu đánh giá.">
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
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>Đang tải báo cáo...</p>
        ) : pageTab === "OVERVIEW" ? (
          <div className="gf-workspace">
            <div className="gymai-kpi-grid">
              <div className="gymai-kpi-card">
                <div className="gymai-kpi-card__label">Tài khoản hoạt động</div>
                <div className="gymai-kpi-card__value tabular-nums">{data.totalUsers}</div>
                <div className="gymai-kpi-card__sub">{data.activeMembers} Hội viên · {data.activeTrainers} PT</div>
              </div>
              <div className="gymai-kpi-card">
                <div className="gymai-kpi-card__label">Phiên phân tích Video</div>
                <div className="gymai-kpi-card__value tabular-nums">{data.totalVideoAnalyses}</div>
                <div className="gymai-kpi-card__sub">{data.evalSetVideoCount} video trong tập mẫu đánh giá</div>
              </div>
              <div className="gymai-kpi-card">
                <div className="gymai-kpi-card__label">Nhật ký tập luyện</div>
                <div className="gymai-kpi-card__value tabular-nums">{data.totalWorkoutSessions}</div>
                <div className="gymai-kpi-card__sub">Tổng buổi tập đã lưu toàn hệ thống</div>
              </div>
            </div>

            <AdminWorkspaceEnhancer />

            <AdminAiTelemetryCard />

            <section className="gymai-card">
              <h2 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 600 }}>Độ chính xác Rule Engine theo từng loại lỗi (Precision / Recall)</h2>
              <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-secondary)" }}>
                Nhãn chuẩn được tổng hợp theo nguyên tắc đa số từ các Huấn luyện viên gắn nhãn ẩn danh.
              </p>
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>Loại lỗi kỹ thuật</th>
                      <th>Số mẫu đã gắn nhãn</th>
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
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--status-success)" }}>{m.precisionPct}%</td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--status-info)" }}>{m.recallPct}%</td>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--brand-orange-light)" }}>{m.f1Pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <section className="gymai-card">
            <h2 style={{ margin: "0 0 14px", fontSize: 19, fontWeight: 600 }}>Quản lý tập video đánh giá AI</h2>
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
          </section>
        )}
      </div>
    </AppShell>
  );
}
