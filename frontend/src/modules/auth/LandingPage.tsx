import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";

const VALUE_PILLARS = [
  {
    title: "Riêng tư tuyệt đối",
    description:
      "Khung xương được trích xuất trực tiếp trên trình duyệt. Video và ảnh gốc không bao giờ rời khỏi thiết bị của bạn.",
  },
  {
    title: "Nhật ký tiếng Việt tự nhiên",
    description:
      "Ghi nhanh buổi tập bằng lời nói hoặc câu chữ thông thường, hệ thống tự động tách bài tập, mức tạ, số rep và RPE.",
  },
  {
    title: "Huấn luyện viên duyệt chéo",
    description:
      "Mỗi bài phân tích đều có thể gửi PT xem lại khung xương 2D, điều chỉnh nhận xét và xác nhận chuẩn kỹ thuật.",
  },
  {
    title: "Theo dõi 1RM & cảnh báo",
    description:
      "Biểu đồ sức mạnh ước tính trực quan cùng cảnh báo kịp thời khi bỏ tập, tăng tạ quá nhanh hoặc chững tạ.",
  },
];

const CORE_EXERCISES = [
  {
    name: "Squat",
    angle: "Góc quay ngang hoặc chéo trước",
    focus: "Độ sâu hông, ổn định khớp gối, độ thẳng lưng và cân bằng hai bên.",
    tag: "Thân dưới",
  },
  {
    name: "Bench Press",
    angle: "Góc quay ngang thân người",
    focus: "Độ sâu hạ thanh đòn, góc khuỷu tay, nhịp đẩy và độ cân đối vai.",
    tag: "Thân trên",
  },
  {
    name: "Deadlift",
    angle: "Góc quay ngang toàn thân",
    focus: "Độ trung lập cột sống, vị trí hông khi nhấc tạ, khóa hông và tốc độ rep.",
    tag: "Toàn thân",
  },
];

export function LandingPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          maxWidth: 1160,
          width: "100%",
          margin: "0 auto",
          padding: "24px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Link to="/">
          <LogoWordmark size="md" />
        </Link>

        <nav style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link to="/login">
            <Button variant="ghost">Đăng nhập</Button>
          </Link>
          <Link to="/register">
            <Button variant="primary">Bắt đầu miễn phí</Button>
          </Link>
        </nav>
      </header>

      <main style={{ flex: 1, maxWidth: 1160, width: "100%", margin: "0 auto", padding: "16px 24px 72px" }}>
        {/* Editorial Hero */}
        <section
          className="gymai-card"
          style={{
            padding: "56px 44px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 40,
            alignItems: "center",
            marginBottom: 40,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 14px",
                borderRadius: "var(--radius-pill)",
                border: "1px solid var(--border-subtle)",
                background: "rgba(26, 34, 25, 0.55)",
                color: "var(--sage-200)",
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 20,
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "var(--accent-terracotta)",
                }}
              />
              Trợ lý kỹ thuật tập gym cùng Huấn luyện viên
            </div>

            <h1
              style={{
                margin: "0 0 18px",
                fontSize: "clamp(34px, 5vw, 52px)",
                lineHeight: 1.12,
                fontWeight: 800,
                letterSpacing: "-0.03em",
              }}
            >
              Tập đúng kỹ thuật.{" "}
              <span style={{ color: "var(--sage-300)" }}>Tiến bộ bền vững.</span>
            </h1>

            <p
              style={{
                margin: "0 0 30px",
                color: "var(--text-secondary)",
                fontSize: 16,
                lineHeight: 1.7,
                maxWidth: 540,
              }}
            >
              Phân tích góc khớp từng rep cho Squat, Bench Press và Deadlift ngay trên
              trình duyệt, ghi nhật ký bằng tiếng Việt tự nhiên và nhận góp ý chính xác từ
              huấn luyện viên của bạn.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <Link to="/register">
                <Button variant="primary" size="lg">
                  Tạo tài khoản hội viên
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Đăng nhập ngay
                </Button>
              </Link>
            </div>
          </div>

          <div
            style={{
              background: "rgba(26, 34, 25, 0.72)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 16,
              padding: 28,
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--sage-300)" }}>
                Tóm tắt phiên tập mẫu
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--cream-50)",
                  background: "rgba(75, 97, 73, 0.45)",
                  padding: "4px 10px",
                  borderRadius: "var(--radius-pill)",
                }}
              >
                Squat · 5 rep
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: "rgba(42, 54, 41, 0.65)",
                  border: "1px solid rgba(120, 149, 117, 0.25)",
                }}
              >
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
                  Độ sâu đạt chuẩn
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "var(--cream-50)" }}>
                  5 / 5 rep
                </div>
              </div>
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: "rgba(42, 54, 41, 0.65)",
                  border: "1px solid rgba(120, 149, 117, 0.25)",
                }}
              >
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
                  1RM ước tính
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "var(--sage-200)" }}>
                  116.7 kg
                </div>
              </div>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: "rgba(194, 105, 62, 0.12)",
                border: "1px solid rgba(194, 105, 62, 0.35)",
                fontSize: 13,
                lineHeight: 1.6,
                color: "var(--cream-100)",
              }}
            >
              <strong style={{ color: "var(--cream-50)" }}>Gợi ý kỹ thuật:</strong> Giữ
              đầu gối mở theo hướng mũi chân ở rep cuối để tăng độ ổn định khi đứng lên.
            </div>
          </div>
        </section>

        {/* 4-Column Value Strip */}
        <section style={{ marginBottom: 48 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 18,
            }}
          >
            {VALUE_PILLARS.map((item) => (
              <article
                key={item.title}
                style={{
                  background: "rgba(42, 54, 41, 0.55)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 14,
                  padding: 22,
                }}
              >
                <h2
                  style={{
                    margin: "0 0 8px",
                    fontSize: 16,
                    fontWeight: 700,
                    color: "var(--cream-50)",
                  }}
                >
                  {item.title}
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.65,
                    color: "var(--text-secondary)",
                  }}
                >
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 3 Core Exercises */}
        <section>
          <div style={{ marginBottom: 22 }}>
            <h2
              style={{
                margin: "0 0 8px",
                fontSize: 26,
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              Tập trung chuyên sâu 3 bài tập nền tảng
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 15 }}>
              Thiết kế bộ tiêu chí hình học riêng biệt cho từng bài tập sức mạnh cốt lõi.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 20,
            }}
          >
            {CORE_EXERCISES.map((ex) => (
              <article key={ex.name} className="gymai-card" style={{ padding: 24 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 14,
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>{ex.name}</h3>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "var(--sage-200)",
                      border: "1px solid var(--border-subtle)",
                      padding: "4px 10px",
                      borderRadius: "var(--radius-pill)",
                    }}
                  >
                    {ex.tag}
                  </span>
                </div>
                <p
                  style={{
                    margin: "0 0 12px",
                    fontSize: 13,
                    color: "var(--sage-300)",
                    fontWeight: 600,
                  }}
                >
                  {ex.angle}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.65,
                    color: "var(--text-secondary)",
                  }}
                >
                  {ex.focus}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: "1px solid rgba(120, 149, 117, 0.2)",
          padding: "24px",
          textAlign: "center",
          fontSize: 13,
          color: "var(--text-muted)",
        }}
      >
        GymAI — Nền tảng phân tích kỹ thuật tập gym và đồng hành cùng huấn luyện viên.
      </footer>
    </div>
  );
}
