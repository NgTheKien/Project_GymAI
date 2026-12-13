import { Link } from "react-router-dom";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { StatusChip } from "../../shared/components/StatusChip";
import { useAuth } from "../auth/AuthContext";

export function TrainerDashboardPage() {
  const { user } = useAuth();

  return (
    <AppShell
      role="TRAINER"
      title="Không gian Huấn luyện viên"
      subtitle="Theo dõi hội viên được phân công và duyệt kết quả phân tích kỹ thuật từ AI."
      headerActions={
        <Link to="/member/profile">
          <Button variant="secondary" size="sm">
            Hồ sơ cá nhân
          </Button>
        </Link>
      }
    >
      <div style={{ display: "grid", gap: 20 }}>
        <section className="gymai-card">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--brand-orange)",
                  marginBottom: 4,
                }}
              >
                Tài khoản Huấn luyện viên
              </div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                Xin chào, {user?.fullName ?? "Huấn luyện viên"}
              </h2>
            </div>
            <StatusChip status={user?.status === "LOCKED" ? "LOCKED" : "ACTIVE"} />
          </div>

          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "var(--text-secondary)" }}>
            Bạn đang đăng nhập đúng phân khu Huấn luyện viên (PT). Khi hội viên được quản trị viên
            phân công gửi bài phân tích Squat, Bench Press hoặc Deadlift, phiên tập sẽ xuất hiện tại
            hàng chờ duyệt của bạn với đầy đủ tọa độ khung xương 2D và nhận xét sơ bộ từ hệ thống.
          </p>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 16,
          }}
        >
          <article className="gymai-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Hàng chờ duyệt bài tập</h3>
              <StatusChip status="PENDING_REVIEW" />
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)" }}>
              Xác nhận, chỉnh sửa hoặc từ chối kết quả phân tích của hội viên phụ trách (đang chuẩn
              bị triển khai ở giai đoạn tiếp theo theo lộ trình SRS).
            </p>
          </article>

          <article className="gymai-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Gắn nhãn ẩn danh tập đánh giá</h3>
              <StatusChip status="AUTO_APPROVED" />
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)" }}>
              Gắn nhãn độc lập cho các phiên đánh giá chất lượng mô hình, giúp đo Precision và Recall
              theo từng nhóm lỗi kỹ thuật.
            </p>
          </article>
        </div>
      </div>
    </AppShell>
  );
}
