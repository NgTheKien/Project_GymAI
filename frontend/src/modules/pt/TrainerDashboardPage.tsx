import { TrainerMemberRadarCard } from "../readiness/TrainerMemberRadarCard";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SectionCard, SegmentedTabs, StatTile } from "../../shared/ui/GymFlowPrimitives";
import { readinessApi, type TrainerRadarResponse } from "../readiness/readinessApi";
import { EXERCISE_LABELS } from "../workout/workoutApi";
import { Member360Drawer } from "./Member360Drawer";
import { ptApi, type AssignedMemberSummary, type PtVideoReviewItem } from "./ptApi";

type DashboardTab = "REVIEWS" | "RADAR";

export function TrainerDashboardPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<DashboardTab>("REVIEWS");
  const [members, setMembers] = useState<AssignedMemberSummary[]>([]);
  const [reviews, setReviews] = useState<PtVideoReviewItem[]>([]);
  const [radar, setRadar] = useState<TrainerRadarResponse | null>(null);
  const [blindTasksCount, setBlindTasksCount] = useState<number>(0);
  const [unlabeledBlindCount, setUnlabeledBlindCount] = useState<number>(0);
  const [selectedMember, setSelectedMember] = useState<AssignedMemberSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      ptApi.listMembers(),
      ptApi.listReviews(),
      ptApi.listBlindEvalTasks(),
      readinessApi.getTrainerRadar(),
    ])
      .then(([mRes, rRes, tRes, radarRes]) => {
        if (!active) return;
        setMembers(mRes.data ?? []);
        setReviews(rRes.data ?? []);
        const tasks = tRes.data ?? [];
        setBlindTasksCount(tasks.length);
        setUnlabeledBlindCount(tasks.filter((x) => x.myLabels.length === 0).length);
        setRadar(radarRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : t("Không thể tải báo cáo huấn luyện viên.", "Could not load trainer overview.")
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const pendingReviews = reviews.filter((r) => r.status === "PENDING_REVIEW");
  const highRiskCount = radar?.summary.highRisk ?? 0;

  const openMember360ById = (memberId: number) => {
    const found = members.find((m) => m.memberId === memberId) ?? null;
    if (found) setSelectedMember(found);
  };

  return (
    <AppShell
      role="TRAINER"
      title={isEn ? "Trainer Overview" : "Báo cáo tổng quan Huấn luyện viên"}
      subtitle={
        isEn
          ? "Track assigned members, video technique review queue, readiness alerts, and blind AI labeling tasks."
          : "Theo dõi hội viên phụ trách, hàng chờ duyệt kỹ thuật, cảnh báo sẵn sàng và nhiệm vụ gắn nhãn đánh giá AI."
      }
      headerActions={
        <Link to="/pt/reviews">
          <Button variant="primary" size="sm">
            {isEn ? `Open Review Queue (${pendingReviews.length})` : `Mở hàng chờ duyệt (${pendingReviews.length})`}
          </Button>
        </Link>
      }
    >
      {error && (
        <div style={{ marginBottom: 18 }}>
          <Toast variant="error" message={error} onClose={() => setError(null)} />
        </div>
      )}

      <div className="gf-workspace">
        <div className="gf-fernly-strip">
          <StatTile
            label={isEn ? "Assigned Members" : "Hội viên phụ trách"}
            value={members.length}
            hint={
              <Link to="/pt/members" style={{ color: "var(--gf-accent)", fontWeight: 600 }}>
                {isEn ? "View roster" : "Xem danh sách"}
              </Link>
            }
            tone="accent"
          />
          <StatTile
            label={isEn ? "Pending Video Reviews" : "Bài tập chờ PT duyệt"}
            value={pendingReviews.length}
            hint={isEn ? `${reviews.length} total sessions` : `Tổng ${reviews.length} phiên`}
            tone={pendingReviews.length > 0 ? "warn" : "ok"}
          />
          <StatTile
            label={isEn ? "High-Risk Readiness" : "Cảnh báo Readiness cao"}
            value={highRiskCount}
            hint={
              <button
                type="button"
                onClick={() => setTab("RADAR")}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "var(--gf-accent)",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "inherit",
                }}
              >
                {isEn ? "Open radar" : "Mở radar"}
              </button>
            }
            tone={highRiskCount > 0 ? "warn" : "ok"}
          />
          <StatTile
            label={isEn ? "Unlabeled Blind Tasks" : "Mẫu ẩn danh chưa gắn nhãn"}
            value={unlabeledBlindCount}
            hint={
              <Link to="/pt/labels" style={{ color: "var(--gf-accent)", fontWeight: 600 }}>
                {isEn ? `Label now (${blindTasksCount} total)` : `Gắn nhãn ngay (${blindTasksCount} mẫu)`}
              </Link>
            }
          />
        </div>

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
              badge: highRiskCount || undefined,
            },
          ]}
        />

        {tab === "REVIEWS" ? (
          <SectionCard
            title={isEn ? "Latest Member Video Analyses" : "Phiên phân tích mới nhất từ hội viên"}
            actions={
              <Link to="/pt/reviews">
                <Button variant="secondary" size="sm">
                  {isEn ? "View all reviews" : "Xem tất cả bài duyệt"}
                </Button>
              </Link>
            }
          >
            {loading ? (
              <p className="gf-card__sub">{isEn ? "Loading data..." : "Đang tải dữ liệu..."}</p>
            ) : reviews.length === 0 ? (
              <div className="gymai-auth-notice">
                {isEn ? "No video analyses submitted by assigned members yet." : "Chưa có phiên phân tích video nào từ hội viên phụ trách."}
              </div>
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{isEn ? "Member" : "Hội viên"}</th>
                      <th>{isEn ? "Exercise" : "Bài tập"}</th>
                      <th>{isEn ? "Reps" : "Số rep"}</th>
                      <th>{isEn ? "Status" : "Trạng thái"}</th>
                      <th>{isEn ? "Date" : "Ngày gửi"}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.slice(0, 6).map((item) => {
                      const hasProfile = members.some((m) => m.memberId === item.memberId);
                      return (
                        <tr key={item.id}>
                          <td style={{ fontWeight: 600 }}>{item.memberName}</td>
                          <td>{EXERCISE_LABELS[item.exercise] ?? item.exercise}</td>
                          <td className="tabular-nums">{item.repCount} rep</td>
                          <td>
                            <span className={`gymai-chip gymai-chip--${item.status === "PENDING_REVIEW" ? "warning" : item.status === "REJECTED" ? "danger" : "success"}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="tabular-nums">{new Date(item.createdAt).toLocaleDateString(isEn ? "en-US" : "vi-VN")}</td>
                          <td>
                            <div style={{ display: "inline-flex", gap: 6 }}>
                              {hasProfile && (
                                <Button type="button" variant="secondary" size="sm" onClick={() => openMember360ById(item.memberId)}>
                                  360°
                                </Button>
                              )}
                              <Link to="/pt/reviews">
                                <Button variant="ghost" size="sm">{isEn ? "Inspect" : "Kiểm tra"}</Button>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        ) : (
          <TrainerMemberRadarCard onSelectMember={openMember360ById} />
        )}
      </div>
      <Member360Drawer member={selectedMember} onClose={() => setSelectedMember(null)} />
    </AppShell>
  );
}
