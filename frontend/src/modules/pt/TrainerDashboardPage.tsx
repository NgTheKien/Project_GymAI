import { TrainerMemberRadarCard } from "../readiness/TrainerMemberRadarCard";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { EXERCISE_LABELS } from "../workout/workoutApi";
import { ptApi, type AssignedMemberSummary, type PtVideoReviewItem } from "./ptApi";

type DashboardTab = "REVIEWS" | "RADAR";

export function TrainerDashboardPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<DashboardTab>("REVIEWS");
  const [members, setMembers] = useState<AssignedMemberSummary[]>([]);
  const [reviews, setReviews] = useState<PtVideoReviewItem[]>([]);
  const [blindTasksCount, setBlindTasksCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([ptApi.listMembers(), ptApi.listReviews(), ptApi.listBlindEvalTasks()])
      .then(([mRes, rRes, tRes]) => {
        if (!active) return;
        setMembers(mRes.data ?? []);
        setReviews(rRes.data ?? []);
        setBlindTasksCount((tRes.data ?? []).length);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không thể tải báo cáo huấn luyện viên.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const pendingReviews = reviews.filter((r) => r.status === "PENDING_REVIEW");

  return (
    <AppShell
      role="TRAINER"
      title="Báo cáo tổng quan Huấn luyện viên"
      subtitle="Theo dõi hội viên phụ trách, hàng chờ duyệt kỹ thuật và nhiệm vụ gắn nhãn đánh giá AI."
      headerActions={
        <Link to="/pt/reviews">
          <Button variant="primary" size="sm">
            Mở hàng chờ duyệt ({pendingReviews.length})
          </Button>
        </Link>
      }
    >
      {error && (
        <div style={{ marginBottom: 18 }}>
          <Toast variant="error" message={error} onClose={() => setError(null)} />
        </div>
      )}

      <div className="gymai-kpi-grid" style={{ marginBottom: 24 }}>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">Hội viên phụ trách</div>
          <div className="gymai-kpi-card__value tabular-nums">{members.length}</div>
          <div className="gymai-kpi-card__sub">
            <Link to="/pt/members" style={{ color: "var(--brand-orange-light)", fontWeight: 600 }}>
              Xem danh sách hội viên
            </Link>
          </div>
        </div>

        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">Bài tập chờ PT duyệt</div>
          <div className="gymai-kpi-card__value tabular-nums">{pendingReviews.length}</div>
          <div className="gymai-kpi-card__sub">Tổng cộng {reviews.length} phiên đã ghi nhận</div>
        </div>

        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">Video gắn nhãn ẩn danh</div>
          <div className="gymai-kpi-card__value tabular-nums">{blindTasksCount}</div>
          <div className="gymai-kpi-card__sub">
            <Link to="/pt/labels" style={{ color: "var(--brand-orange-light)", fontWeight: 600 }}>
              Gắn nhãn chuẩn AI
            </Link>
          </div>
        </div>
      </div>

      <div className="gf-workspace">
        <SegmentedTabs
          active={tab}
          onChange={setTab}
          tabs={[
            {
              key: "REVIEWS",
              label: isEn ? "Recent Video Reviews" : "Phiên phân tích mới nhất",
              badge: pendingReviews.length || undefined,
            },
            {
              key: "RADAR",
              label: isEn ? "Member Readiness Radar" : "Radar cảnh báo hội viên",
            },
          ]}
        />

        {tab === "REVIEWS" ? (
          <section className="gymai-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Phiên phân tích mới nhất từ hội viên</h2>
              <Link to="/pt/reviews"><Button variant="secondary" size="sm">Xem tất cả bài duyệt</Button></Link>
            </div>

            {loading ? (
              <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>Đang tải dữ liệu...</p>
            ) : reviews.length === 0 ? (
              <div className="gymai-auth-notice">Chưa có phiên phân tích video nào từ hội viên phụ trách.</div>
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>Hội viên</th>
                      <th>Bài tập</th>
                      <th>Số rep</th>
                      <th>Trạng thái</th>
                      <th>Ngày gửi</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600 }}>{item.memberName}</td>
                        <td>{EXERCISE_LABELS[item.exercise] ?? item.exercise}</td>
                        <td className="tabular-nums">{item.repCount} rep</td>
                        <td>
                          <span className={`gymai-chip gymai-chip--${item.status === "PENDING_REVIEW" ? "warning" : item.status === "REJECTED" ? "danger" : "success"}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="tabular-nums">{new Date(item.createdAt).toLocaleDateString("vi-VN")}</td>
                        <td><Link to="/pt/reviews"><Button variant="ghost" size="sm">Kiểm tra</Button></Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <TrainerMemberRadarCard />
        )}
      </div>
    </AppShell>
  );
}
