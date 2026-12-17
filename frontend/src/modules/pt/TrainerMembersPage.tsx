import { TrainerMemberRadarCard } from "../readiness/TrainerMemberRadarCard";
import { TrainerCoachingNotesCard } from "../coaching/TrainerCoachingNotesCard";
import { TrainerWorkspaceEnhancer } from "./TrainerWorkspaceEnhancer";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { ptApi, type AssignedMemberSummary } from "./ptApi";

export function TrainerMembersPage() {
  const [members, setMembers] = useState<AssignedMemberSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ptApi.listMembers()
      .then((res) => { if (active) setMembers(res.data ?? []); })
      .catch((err) => { if (active) setError(err instanceof ApiError ? err.message : "Không thể tải danh sách hội viên."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <AppShell role="TRAINER" title="Hội viên phụ trách" subtitle="Danh sách hội viên đã được phân công cho bạn theo dõi kỹ thuật và duyệt bài tập.">
      {error && <div style={{ marginBottom: 18 }}><Toast variant="error" message={error} onClose={() => setError(null)} /></div>}
      <section className="gymai-card">
        {loading ? (
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>Đang tải danh sách hội viên...</p>
        ) : members.length === 0 ? (
          <div className="gymai-auth-notice">Bạn chưa được phân công hội viên nào. Liên hệ Quản trị viên để nhận hội viên.</div>
        ) : (
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>Họ và tên</th>
                  <th>Email</th>
                  <th>Chỉ số cơ thể</th>
                  <th>Video đã nộp</th>
                  <th>Chờ duyệt</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.memberId}>
                    <td style={{ fontWeight: 600 }}>{m.fullName}</td>
                    <td>{m.email}</td>
                    <td className="tabular-nums">{m.heightCm ? `${m.heightCm} cm` : "—"} · {m.weightKg ? `${m.weightKg} kg` : "—"}</td>
                    <td className="tabular-nums">{m.totalVideoAnalyses}</td>
                    <td><span className={`gymai-chip gymai-chip--${m.pendingReviewCount > 0 ? "warning" : "success"}`}>{m.pendingReviewCount} chờ duyệt</span></td>
                    <td><Link to="/pt/reviews"><Button variant="secondary" size="sm">Duyệt bài →</Button></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    
      <div style={{ marginTop: 20 }}><TrainerWorkspaceEnhancer /></div>
    
      <div style={{ marginTop: 20 }}><TrainerCoachingNotesCard /></div>
    
      <div style={{ marginTop: 20 }}><TrainerMemberRadarCard /></div>
    </AppShell>
  );
}
