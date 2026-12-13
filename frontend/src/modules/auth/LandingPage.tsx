import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";

const TICKER_PILLARS = [
  "SQUAT",
  "BENCH PRESS",
  "DEADLIFT",
  "100% XỬ LÝ TRÊN TRÌNH DUYỆT",
  "PT DUYỆT 2 LỚP",
  "NHẬT KÝ TIẾNG VIỆT",
  "1RM EPLEY",
];

const TRUST_STATS = [
  { value: "33 khớp", label: "Theo dõi khung xương toàn thân" },
  { value: "1RM Epley", label: "Ước tính sức mạnh theo từng buổi" },
  { value: "Tiếng Việt", label: "Ghi nhật ký tự nhiên bằng giọng nói" },
];

const VALUE_PILLARS = [
  {
    title: "Riêng tư tuyệt đối",
    description:
      "Khung xương được trích xuất trực tiếp trên trình duyệt. Video và ảnh gốc không rời khỏi thiết bị của bạn.",
  },
  {
    title: "Nhật ký tiếng Việt tự nhiên",
    description:
      "Ghi nhanh buổi tập bằng lời nói hoặc câu chữ thông thường, hệ thống tự động tách bài tập, mức tạ, số rep và RPE.",
  },
  {
    title: "Huấn luyện viên duyệt chéo",
    description:
      "Mỗi bài phân tích có thể gửi PT xem lại khung xương 2D, điều chỉnh nhận xét và xác nhận chuẩn kỹ thuật.",
  },
  {
    title: "Theo dõi 1RM & cảnh báo",
    description:
      "Biểu đồ sức mạnh ước tính trực quan cùng cảnh báo kịp thời khi bỏ tập, tăng tạ quá nhanh hoặc chững tạ.",
  },
];

const CORE_EXERCISES = [
  {
    num: "01",
    name: "Squat",
    image: "/images/hero-squat.png",
    alt: "Minh họa phân tích kỹ thuật Squat với điểm khớp AI",
    angle: "Góc quay ngang hoặc chéo trước",
    focus: "Đo độ sâu hông, ổn định khớp gối, độ thẳng cột sống và độ cân bằng hai bên qua từng rep.",
    tag: "Thân dưới",
  },
  {
    num: "02",
    name: "Bench Press",
    image: "/images/bench-press.png",
    alt: "Minh họa phân tích kỹ thuật Bench Press với điểm khớp AI",
    angle: "Góc quay ngang thân người",
    focus: "Kiểm tra độ sâu hạ thanh đòn, góc khuỷu tay, nhịp đẩy và độ cân đối của hai vai.",
    tag: "Thân trên",
  },
  {
    num: "03",
    name: "Deadlift",
    image: "/images/deadlift.png",
    alt: "Minh họa phân tích kỹ thuật Deadlift với điểm khớp AI",
    angle: "Góc quay ngang toàn thân",
    focus: "Đánh giá độ trung lập cột sống, vị trí hông khi nhấc tạ, pha khóa hông và nhịp độ kéo.",
    tag: "Toàn thân",
  },
];

const WHY_GYMAI = [
  {
    num: "01",
    title: "Phân tích hình học minh bạch theo từng rep",
    description:
      "Không đưa điểm số mơ hồ. GymAI đo trực tiếp góc gập gối, góc hông, độ nghiêng thân và chỉ rõ rep nào đạt chuẩn, rep nào cần chỉnh.",
  },
  {
    num: "02",
    title: "Kết hợp AI và Huấn luyện viên thực tế",
    description:
      "Người tập có thể tự luyện với phản hồi tức thì hoặc đồng hành cùng PT phụ trách để duyệt chéo từng buổi tập quan trọng.",
  },
  {
    num: "03",
    title: "Giữ trọn quyền riêng tư hình ảnh cá nhân",
    description:
      "Quá trình nhận diện 33 điểm khớp diễn ra ngay trên trình duyệt. Hệ thống chỉ lưu dữ liệu khung xương 2D gọn nhẹ phục vụ phân tích.",
  },
  {
    num: "04",
    title: "Nhật ký tập luyện gọn nhẹ, theo dõi dài hạn",
    description:
      "Từ ghi chú tiếng Việt tự nhiên đến biểu đồ tiến độ 1RM và cảnh báo tập quá sức, mọi dữ liệu đều gắn liền trong một hồ sơ duy nhất.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "Bước 01",
    title: "Quay tư thế đứng hoặc video bài tập",
    description:
      "Chọn ảnh tư thế tĩnh hoặc video Squat, Bench Press, Deadlift trực tiếp trên máy. Trình duyệt tự trích xuất 33 điểm khớp mà không tải video gốc lên máy chủ.",
  },
  {
    step: "Bước 02",
    title: "Nhận báo cáo góc khớp & ghi nhật ký",
    description:
      "Xem ngay các lỗi kỹ thuật nổi bật theo từng rep, kết hợp ghi nhanh mức tạ, số hiệp và cảm nhận buổi tập bằng tiếng Việt tự nhiên.",
  },
  {
    step: "Bước 03",
    title: "PT duyệt chéo & theo dõi tiến độ 1RM",
    description:
      "Huấn luyện viên xem lại khung xương 2D để xác nhận hoặc bổ sung góp ý, đồng thời biểu đồ 1RM cập nhật liên tục theo từng tuần tập.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Video tập luyện của tôi có bị tải lên máy chủ không?",
    answer:
      "Không. Việc nhận diện khung xương diễn ra trực tiếp trên trình duyệt của bạn. Chỉ dữ liệu tọa độ khớp 2D và chỉ số góc khớp được lưu để phân tích và cho PT xem lại.",
  },
  {
    question: "GymAI hiện hỗ trợ phân tích những bài tập nào?",
    answer:
      "Hệ thống tập trung chuyên sâu vào đánh giá tư thế tĩnh và 3 bài tập sức mạnh nền tảng: Squat, Bench Press và Deadlift.",
  },
  {
    question: "Nếu tôi chưa có Huấn luyện viên phụ trách thì sao?",
    answer:
      "Bạn vẫn sử dụng đầy đủ tính năng phân tích kỹ thuật, ghi nhật ký tập luyện và theo dõi tiến độ 1RM. Kết quả của bạn sẽ được tự động duyệt ngay lập tức.",
  },
  {
    question: "Ghi nhật ký tiếng Việt tự nhiên hoạt động như thế nào?",
    answer:
      "Bạn chỉ cần nói hoặc nhập câu tự nhiên như bài tập, số hiệp, số rep và mức tạ. Hệ thống tự tách thành dữ liệu chuẩn hóa và cho phép bạn chỉnh tay nếu cần.",
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Sticky Obsidian Navbar */}
      <header className="gymai-landing-header">
        <div className="gymai-landing-header__inner">
          <Link to="/">
            <LogoWordmark size="md" />
          </Link>

          <nav className="gymai-landing-links" aria-label="Điều hướng trang chủ">
            <a href="#tinh-nang">Tính năng</a>
            <a href="#bai-tap">Bài tập</a>
            <a href="#ly-do">Lợi thế</a>
            <a href="#quy-trinh">Quy trình</a>
            <a href="#hoi-dap">Hỏi đáp</a>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ThemeToggle />
            <Link to="/login" className="gymai-nav-login">
              <Button variant="ghost" size="sm">
                Đăng nhập
              </Button>
            </Link>
            <Link to="/register" className="gymai-nav-cta">
              <Button variant="primary" size="sm">
                Bắt đầu miễn phí
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {/* Split Hero with GymFlow Speed Streaks & Display Headline */}
        <section className="hs-hero-wrap">
          <div className="hs-streaks" aria-hidden="true">
            <span className="hs-streak" />
            <span className="hs-streak" />
            <span className="hs-streak" />
            <span className="hs-streak" />
            <span className="hs-streak" />
            <span className="hs-streak" />
          </div>

          <div
            style={{
              position: "relative",
              zIndex: 1,
              maxWidth: 1200,
              width: "100%",
              margin: "0 auto",
              padding: "56px 24px 52px",
            }}
          >
            <div className="gymai-hero-grid">
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 14px",
                    borderRadius: "var(--radius-pill)",
                    border: "1px solid var(--border-accent)",
                    background: "rgba(255, 90, 31, 0.12)",
                    color: "var(--brand-orange-light)",
                    fontSize: 13,
                    fontWeight: 600,
                    marginBottom: 22,
                  }}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: "var(--brand-orange)",
                    }}
                  />
                  Nền tảng phân tích kỹ thuật tập gym cùng Huấn luyện viên
                </div>

                <h1 className="hs-title">
                  <span className="hs-title__line1">Tập đúng kỹ thuật.</span>
                  <br />
                  <span className="hs-title__accent">Tiến bộ rõ ràng.</span>
                </h1>

                <p
                  style={{
                    margin: "0 0 30px",
                    color: "var(--text-secondary)",
                    fontSize: 16,
                    lineHeight: 1.72,
                    maxWidth: 540,
                  }}
                >
                  Phân tích góc khớp từng rep cho Squat, Bench Press và Deadlift ngay trên
                  trình duyệt, ghi nhật ký bằng tiếng Việt tự nhiên và đồng bộ góp ý chính
                  xác cùng huấn luyện viên của bạn.
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 36 }}>
                  <Link to="/register">
                    <Button variant="primary" size="lg">
                      Bắt đầu miễn phí
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="secondary" size="lg">
                      Đăng nhập tài khoản
                    </Button>
                  </Link>
                </div>

                {/* 3 Trust Stats */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 14,
                    paddingTop: 24,
                    borderTop: "1px solid var(--border-subtle)",
                  }}
                >
                  {TRUST_STATS.map((stat) => (
                    <div key={stat.value}>
                      <div
                        className="tabular-nums"
                        style={{
                          fontSize: 20,
                          fontWeight: 800,
                          color: "var(--text-primary)",
                          letterSpacing: "-0.02em",
                          marginBottom: 4,
                        }}
                      >
                        {stat.value}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          lineHeight: 1.45,
                          color: "var(--text-secondary)",
                        }}
                      >
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Dramatic Athlete Stage with Frosted Floating Glass Cards */}
              <div className="gymai-hero-stage beam beam-slow">
                <div className="gymai-hero-halo" aria-hidden="true" />
                <div className="gymai-hero-watermark" aria-hidden="true">
                  GYMAI
                </div>

                <img
                  src="/images/hero-squat.png"
                  alt="Vận động viên thực hiện Squat với khung xương phân tích kỹ thuật GymAI"
                  className="gymai-hero-img"
                />

                <div className="hv-card hv-card--1">
                  <span className="hv-card__label">Quyền riêng tư</span>
                  <span className="hv-card__val">0 video gửi máy chủ</span>
                </div>

                <div className="hv-card hv-card--2">
                  <span className="hv-card__label">Bài tập cốt lõi</span>
                  <span className="hv-card__val">3 bài · 33 khớp</span>
                </div>

                <div className="hv-card hv-card--3">
                  <span className="hv-card__label">Kiểm duyệt 2 lớp</span>
                  <span className="hv-card__val">AI &amp; Huấn luyện viên</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tilted Flame Orange Scrolling Ribbon */}
        <div className="ticker-tilt-wrap" aria-label="Các trụ cột cốt lõi của GymAI">
          <div className="ticker-tilt">
            <div className="ticker-track">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  style={{ display: "inline-flex", alignItems: "center", gap: 28 }}
                  aria-hidden={dup === 1 ? "true" : undefined}
                >
                  {TICKER_PILLARS.map((label) => (
                    <span key={`${dup}-${label}`} className="ticker-item">
                      <span>{label}</span>
                      <span className="ticker-dot" aria-hidden="true" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Column Value Strip (#141418) */}
        <section
          id="tinh-nang"
          style={{
            background: "var(--bg-surface)",
            borderTop: "1px solid var(--border-subtle)",
            borderBottom: "1px solid var(--border-subtle)",
            padding: "48px 24px",
          }}
        >
          <div
            style={{
              maxWidth: 1200,
              margin: "0 auto",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 20,
            }}
          >
            {VALUE_PILLARS.map((item) => (
              <article
                key={item.title}
                style={{
                  background: "var(--bg-card)",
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
                    color: "var(--text-primary)",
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

        {/* 3-Card Core Exercises Showcase */}
        <section
          id="bai-tap"
          style={{
            maxWidth: 1200,
            width: "100%",
            margin: "0 auto",
            padding: "72px 24px 36px",
          }}
        >
          <div style={{ marginBottom: 28 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 8,
              }}
            >
              Chuyên sâu 3 bài tập cốt lõi
            </div>
            <h2
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.4vw, 36px)",
                fontWeight: 800,
                letterSpacing: "-0.025em",
              }}
            >
              Chuẩn hóa kỹ thuật cho mọi mức tạ
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 15, maxWidth: 620 }}>
              Mỗi bài tập sở hữu bộ tiêu chí hình học riêng biệt, giúp bạn nhìn rõ điểm mạnh
              và sai lệch kỹ thuật ngay sau khi hoàn thành hiệp tập.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 22,
            }}
          >
            {CORE_EXERCISES.map((ex) => (
              <article key={ex.name} className="program-poster beam beam-slow">
                <img
                  src={ex.image}
                  alt={ex.alt}
                  className="program-poster__img"
                />
                <div className="program-poster__scrim" aria-hidden="true" />
                <span className="program-poster__num" aria-hidden="true">
                  {ex.num}
                </span>

                <div className="program-poster__body">
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      color: "#ffb18a",
                      background: "rgba(11, 11, 13, 0.78)",
                      border: "1px solid rgba(255, 90, 31, 0.5)",
                      padding: "4px 11px",
                      borderRadius: "var(--radius-pill)",
                      marginBottom: 12,
                    }}
                  >
                    {ex.tag}
                  </span>
                  <h3
                    style={{
                      margin: "0 0 6px",
                      fontSize: 26,
                      fontWeight: 900,
                      letterSpacing: "-0.02em",
                      color: "#ffffff",
                    }}
                  >
                    {ex.name}
                  </h3>
                  <p
                    style={{
                      margin: "0 0 8px",
                      fontSize: 13,
                      color: "#ff9b6a",
                      fontWeight: 600,
                    }}
                  >
                    {ex.angle}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: "rgba(255, 255, 255, 0.84)",
                    }}
                  >
                    {ex.focus}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* IronGym 2x2 Numbered Grid */}
        <section
          id="ly-do"
          style={{
            maxWidth: 1200,
            width: "100%",
            margin: "0 auto",
            padding: "56px 24px",
          }}
        >
          <div style={{ marginBottom: 28 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 8,
              }}
            >
              Lợi thế cốt lõi
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: "clamp(26px, 3.4vw, 36px)",
                fontWeight: 800,
                letterSpacing: "-0.025em",
              }}
            >
              Tại sao người tập và PT chọn GymAI?
            </h2>
          </div>

          <div className="gymai-why-grid">
            {WHY_GYMAI.map((item) => (
              <article key={item.num} className="gymai-why-card">
                <div className="gymai-why-card__num">{item.num}</div>
                <h3 style={{ margin: "0 0 10px", fontSize: 19, fontWeight: 700 }}>
                  {item.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.7,
                    color: "var(--text-secondary)",
                  }}
                >
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* MaxFit 3-Step Workflow Split with /images/posture-scan.png */}
        <section
          id="quy-trinh"
          style={{
            background: "var(--bg-surface)",
            borderTop: "1px solid var(--border-subtle)",
            borderBottom: "1px solid var(--border-subtle)",
            padding: "68px 24px",
          }}
        >
          <div style={{ maxWidth: 1200, margin: "0 auto" }} className="gymai-workflow-split">
            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--brand-orange)",
                  marginBottom: 8,
                }}
              >
                Quy trình sử dụng
              </div>
              <h2
                style={{
                  margin: "0 0 12px",
                  fontSize: "clamp(26px, 3.4vw, 36px)",
                  fontWeight: 800,
                  letterSpacing: "-0.025em",
                }}
              >
                Từ khung hình đầu tiên đến tiến bộ rõ rệt
              </h2>
              <p
                style={{
                  margin: "0 0 28px",
                  color: "var(--text-secondary)",
                  fontSize: 15,
                  lineHeight: 1.65,
                }}
              >
                Ba bước gọn gàng giúp bạn kiểm soát form tập và đồng hành chặt chẽ cùng huấn
                luyện viên mỗi ngày.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {WORKFLOW_STEPS.map((s) => (
                  <div
                    key={s.step}
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 14,
                      padding: "18px 20px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: "var(--brand-orange)",
                        marginBottom: 6,
                      }}
                    >
                      {s.step}
                    </div>
                    <h3 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 700 }}>
                      {s.title}
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 14,
                        lineHeight: 1.65,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {s.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                position: "relative",
                borderRadius: 20,
                overflow: "hidden",
                border: "1px solid var(--border-accent)",
                background: "#0b0b0d",
                boxShadow: "var(--shadow-elevated)",
              }}
            >
              <img
                src="/images/posture-scan.png"
                alt="Quét tư thế đứng thẳng với trục dọi kiểm tra cân bằng hình thể"
                style={{
                  width: "100%",
                  height: 500,
                  objectFit: "cover",
                  display: "block",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: "auto 16px 16px 16px",
                  padding: "14px 16px",
                  borderRadius: 12,
                  background: "rgba(11, 11, 13, 0.86)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--brand-orange-light)" }}>
                  Đánh giá tư thế & trục cân bằng
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
                  Kiểm tra độ cân đối vai, hông và trục cột sống trước khi bước vào các bài tập nặng.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section
          id="hoi-dap"
          style={{
            maxWidth: 900,
            width: "100%",
            margin: "0 auto",
            padding: "68px 24px 48px",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 8,
              }}
            >
              Câu hỏi thường gặp
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: "clamp(26px, 3.4vw, 34px)",
                fontWeight: 800,
                letterSpacing: "-0.025em",
              }}
            >
              Giải đáp nhanh trước khi bắt đầu
            </h2>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.question}
                  className={`gymai-faq-item ${isOpen ? "gymai-faq-item--open" : ""}`}
                >
                  <button
                    type="button"
                    className="gymai-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.question}</span>
                    <span
                      style={{
                        color: "var(--brand-orange)",
                        fontSize: 20,
                        fontWeight: 700,
                        lineHeight: 1,
                        flexShrink: 0,
                      }}
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: "0 22px 20px",
                        fontSize: 14,
                        lineHeight: 1.7,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Full-bleed Flame Orange CTA Band */}
        <section className="cta-full">
          <div className="cta-full__inner">
            <h2 className="cta-full__title">
              Sẵn sàng nâng chuẩn từng buổi tập của bạn?
            </h2>
            <p className="cta-full__sub">
              Tạo tài khoản hội viên ngay hôm nay để phân tích kỹ thuật trên trình duyệt,
              lưu nhật ký tiếng Việt và theo dõi sức mạnh 1RM dài hạn.
            </p>
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 12 }}>
              <Link to="/register" className="cta-full__btn">
                Bắt đầu miễn phí
              </Link>
              <Link to="/login" className="cta-full__btn cta-full__btn--outline">
                Đăng nhập tài khoản
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: "1px solid var(--border-subtle)",
          background: "var(--bg-surface)",
          padding: "28px 24px",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <LogoWordmark size="sm" />
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
            GymAI — Nền tảng phân tích kỹ thuật tập gym và đồng hành cùng huấn luyện viên.
          </span>
        </div>
      </footer>
    </div>
  );
}
