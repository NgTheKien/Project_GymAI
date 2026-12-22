import { Member360Drawer } from "./Member360Drawer";
import { TrainerMembersWorkspace } from "./TrainerMembersWorkspace";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { EmptyState, SectionCard, SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { ptApi, type AssignedMemberSummary } from "./ptApi";

type TrainerMembersTab = "ASSIGNED" | "WORKSPACE";

export function TrainerMembersPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<TrainerMembersTab>("ASSIGNED");
  const [members, setMembers] = useState<AssignedMemberSummary[]>([]);
  const [selectedMember, setSelectedMember] = useState<AssignedMemberSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ptApi.listMembers()
      .then((res) => { if (active) setMembers(res.data ?? []); })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : isEn ? "Could not load assigned members." : "Không thể tải danh sách hội viên."
          );
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isEn]);

  return (
    <AppShell
      role="TRAINER"
      title={isEn ? "Assigned Members" : "Hội viên phụ trách"}
      subtitle={
        isEn
          ? "Manage members assigned to you for technique tracking, readiness radar, and coaching notes."
          : "Danh sách hội viên đã được phân công cho bạn theo dõi kỹ thuật, radar sẵn sàng và ghi chú HLV."
      }
    >
      {error && <div style={{ marginBottom: 18 }}><Toast variant="error" message={error} onClose={() => setError(null)} /></div>}
      <div className="gf-workspace">
        <SegmentedTabs
          active={tab}
          onChange={setTab}
          tabs={[
            {
              key: "ASSIGNED",
              label: isEn ? "Assigned Roster" : "Danh sách phân công",
              badge: members.length || undefined,
            },
            {
              key: "WORKSPACE",
              label: isEn ? "Radar & Coaching Notes" : "Radar & Ghi chú HLV",
            },
          ]}
        />

        {tab === "ASSIGNED" ? (
          <SectionCard title={isEn ? "Member Roster" : "Hội viên đang phụ trách"}>
            {loading ? (
              <p className="gf-card__sub">{isEn ? "Loading members..." : "Đang tải danh sách hội viên..."}</p>
            ) : members.length === 0 ? (
              <EmptyState
                title={isEn ? "No assigned members yet" : "Chưa được phân công hội viên nào"}
                description={
                  isEn
                    ? "Contact an Administrator to assign members to your roster."
                    : "Liên hệ Quản trị viên để nhận phân công hội viên."
                }
              />
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{isEn ? "Full Name" : "Họ và tên"}</th>
                      <th>Email</th>
                      <th>{isEn ? "Body Metrics" : "Chỉ số cơ thể"}</th>
                      <th>{isEn ? "Videos" : "Video đã nộp"}</th>
                      <th>{isEn ? "Pending" : "Chờ duyệt"}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr
                        key={m.memberId}
                        onClick={() => setSelectedMember(m)}
                        style={{ cursor: "pointer" }}
                      >
                        <td style={{ fontWeight: 600 }}>{m.fullName}</td>
                        <td>{m.email}</td>
                        <td className="tabular-nums">{m.heightCm ? `${m.heightCm} cm` : "—"} · {m.weightKg ? `${m.weightKg} kg` : "—"}</td>
                        <td className="tabular-nums">{m.totalVideoAnalyses}</td>
                        <td>
                          <span className={`gymai-chip gymai-chip--${m.pendingReviewCount > 0 ? "warning" : "success"}`}>
                            {m.pendingReviewCount} {isEn ? "pending" : "chờ duyệt"}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "inline-flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
                            <Button type="button" variant="primary" size="sm" onClick={() => setSelectedMember(m)}>
                              {isEn ? "360° Profile" : "Hồ sơ 360°"}
                            </Button>
                            <Link to="/pt/reviews"><Button variant="secondary" size="sm">{isEn ? "Review" : "Duyệt bài"}</Button></Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        ) : (
          <TrainerMembersWorkspace />
        )}
      </div>
      <Member360Drawer member={selectedMember} onClose={() => setSelectedMember(null)} />
    </AppShell>
  );
}
