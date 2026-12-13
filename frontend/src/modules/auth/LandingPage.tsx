import { useState } from "react";
import { Link } from "react-router-dom";
import { BiomechanicalHudOverlay } from "../../shared/components/BiomechanicalHudOverlay";
import { Button } from "../../shared/components/Button";
import { CountUpOnView } from "../../shared/components/CountUpOnView";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ScrollProgressNav } from "../../shared/components/ScrollProgressNav";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { InteractiveBiomechanicsLab } from "./InteractiveBiomechanicsLab";
import { LiveVoiceLogPreview } from "./LiveVoiceLogPreview";
import { StickyScrollytelling } from "./StickyScrollytelling";
import { StrengthCalculator } from "./StrengthCalculator";

const TRUST_STATS = [
  { target: 0, suffix: " video rời máy", label: "Xử lý trực tiếp trên trình duyệt" },
  { target: 3, suffix: " bài tập cốt lõi", label: "Squat, Bench Press & Deadlift" },
  { target: 2, suffix: " lớp kiểm tra", label: "AI chấm tự động & PT duyệt lại" },
  { target: 1, suffix: " câu ghi nhật ký", label: "Nói hoặc gõ tiếng Việt tự nhiên" },
];

const WHY_GYMAI = [
  {
    num: "01",
    title: "Riêng tư tuyệt đối trên điện thoại",
    description:
      "Việc nhận diện 33 điểm khớp diễn ra ngay trên trình duyệt. Video và ảnh tập luyện gốc không bao giờ bị tải lên máy chủ.",
  },
  {
    num: "02",
    title: "Chỉ đúng lỗi, không nói chung chung",
    description:
      "Thay vì chấm điểm mơ hồ, GymAI đo rõ góc gối, khuỷu tay, lưng dưới và chỉ chính xác nhịp nào đạt, nhịp nào cần chỉnh ngay.",
  },
  {
    num: "03",
    title: "Ghi buổi tập nhanh bằng một câu nói",
    description:
      "Chỉ cần nói hoặc gõ một câu tiếng Việt tự nhiên, hệ thống tự tách bài tập, mức tạ, số nhịp và vẽ biểu đồ sức mạnh tăng mỗi tuần.",
  },
  {
    num: "04",
    title: "Huấn luyện viên đồng hành từng phiên",
    description:
      "Bạn có thể tự tập với phản hồi tức thì hoặc gửi khung xương 2D cho PT phụ trách xem lại, xác nhận và bổ sung góp ý chuyên sâu.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Video tập luyện của tôi có bị tải lên máy chủ không?",
    answer:
      "Không. Việc nhận diện khung xương diễn ra trực tiếp trên trình duyệt của bạn. Hệ thống chỉ lưu tọa độ khớp 2D gọn nhẹ để phân tích và cho huấn luyện viên xem lại.",
  },
  {
    question: "GymAI hiện hỗ trợ phân tích những bài tập nào?",
    answer:
      "GymAI tập trung chuyên sâu vào kiểm tra tư thế đứng và 3 bài tập sức mạnh nền tảng: Squat, Bench Press và Deadlift.",
  },
  {
    question: "Nếu tôi chưa có Huấn luyện viên phụ trách thì sao?",
    answer:
      "Bạn vẫn sử dụng đầy đủ tính năng chấm lỗi kỹ thuật, ghi nhật ký tập luyện và theo dõi sức mạnh tăng mỗi tuần. Kết quả của bạn sẽ được duyệt tự động ngay lập tức.",
  },
  {
    question: "Ghi nhật ký tiếng Việt tự nhiên hoạt động như thế nào?",
    answer:
      "Bạn chỉ cần nói hoặc nhập một câu như khi nhắn tin: tên bài tập, số hiệp, số nhịp và mức tạ. Hệ thống tự sắp xếp gọn gàng vào lịch sử tập và cho phép chỉnh tay bất cứ lúc nào.",
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <ScrollProgressNav />
      {/* Sticky Obsidian Navbar */}
      <header className="gymai-landing-header">
        <div className="gymai-landing-header__inner">
          <Link to="/">
            <LogoWordmark size="md" />
          </Link>

          <nav className="gymai-landing-links" aria-label="Điều hướng trang chủ">
            <a href="#bai-tap">Xem thử</a>
            <a href="#so-sanh">So sánh</a>
            <a href="#tinh-1rm">Tính 1RM</a>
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
        {/* Calm Editorial Split Hero */}
        <section id="tong-quan" className="hs-hero-wrap">
          <div className="gymai-tech-grid" aria-hidden="true" />

          <div
            style={{
              position: "relative",
              zIndex: 1,
              maxWidth: 1200,
              width: "100%",
              margin: "0 auto",
              padding: "80px 24px 72px",
            }}
          >
            <div className="gymai-hero-grid">
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.09em",
                    color: "var(--brand-orange)",
                    marginBottom: 18,
                  }}
                >
                  TRỢ LÝ KỸ THUẬT TẬP GYM &amp; HUẤN LUYỆN VIÊN
                </div>

                <h1 className="hs-title">
                  <span className="hs-title__line1">Tập đúng từng nhịp.</span>
                  <span className="hs-title__muted">An toàn mỗi lần nâng tạ.</span>
                </h1>

                <p
                  style={{
                    margin: "0 0 32px",
                    color: "var(--text-secondary)",
                    fontSize: 16,
                    lineHeight: 1.72,
                    maxWidth: 520,
                  }}
                >
                  Chấm lỗi chuẩn xác từng nhịp cho Squat, Bench Press và Deadlift ngay trên trình
                  duyệt, ghi buổi tập bằng một câu tiếng Việt và theo dõi sức mạnh tăng mỗi tuần
                  cùng huấn luyện viên.
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
                  <Link to="/register">
                    <Button variant="primary" size="lg">
                      Bắt đầu miễn phí
                    </Button>
                  </Link>
                  <a href="#bai-tap">
                    <Button variant="secondary" size="lg">
                      Xem thử phân tích
                    </Button>
                  </a>
                </div>
              </div>

              {/* Right Clean 1px-Bordered Architectural Frame */}
              <div className="gymai-hero-stage gymai-photo-dark-surface">
                <img
                  src="/images/hero-squat.png"
                  alt="Vận động viên thực hiện Squat với khung xương phân tích kỹ thuật GymAI"
                  className="gymai-hero-img"
                />
                <BiomechanicalHudOverlay preset="squat" compact />
              </div>
            </div>

            {/* Quiet 4-Column Hairline Trust Strip */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 20,
                marginTop: 64,
                paddingTop: 28,
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              {TRUST_STATS.map((stat) => (
                <div key={stat.label}>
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
                    <CountUpOnView target={stat.target} suffix={stat.suffix} />
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      lineHeight: 1.5,
                      color: "var(--text-muted)",
                    }}
                  >
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Biomechanics Lab */}
        <section
          id="bai-tap"
          style={{
            maxWidth: 1200,
            width: "100%",
            margin: "0 auto",
            padding: "88px 24px 48px",
            borderTop: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ marginBottom: 32 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 8,
              }}
            >
              Trải nghiệm trực tiếp
            </div>
            <h2
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.4vw, 38px)",
                fontWeight: 800,
                letterSpacing: "-0.03em",
              }}
            >
              Chấm lỗi chuẩn xác từng nhịp
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 15, maxWidth: 620, lineHeight: 1.65 }}>
              Chuyển giữa Squat, Bench Press và Deadlift để xem GymAI đo góc khớp, so sánh ngưỡng
              an toàn và gợi ý cách chỉnh form dễ hiểu cho từng bài tập.
            </p>
          </div>

          <InteractiveBiomechanicsLab />
        </section>

        {/* Section 3: Calm Before / After Comparison */}
        <section
          id="so-sanh"
          style={{
            maxWidth: 1200,
            width: "100%",
            margin: "0 auto",
            padding: "48px 24px 64px",
          }}
        >
          <BeforeAfterSlider />
        </section>

        {/* Section 3b: Hevy-inspired Interactive 1RM Calculator */}
        <section
          id="tinh-1rm"
          style={{
            maxWidth: 1200,
            width: "100%",
            margin: "0 auto",
            padding: "24px 24px 64px",
          }}
        >
          <StrengthCalculator />
        </section>

        {/* Section 3c: Vietnamese Natural-Language & Web Speech API Sandbox */}
        <LiveVoiceLogPreview />

        {/* Section 4: Inverted Gallery Editorial Band (01–04) */}
        <section id="ly-do" className="gymai-band-inverted">
          <div className="gymai-band-inverted__inner">
            <div style={{ marginBottom: 36 }}>
              <div className="gymai-band-inverted__eyebrow">Vì sao chọn GymAI</div>
              <h2
                style={{
                  margin: 0,
                  fontSize: "clamp(26px, 3.4vw, 38px)",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                }}
              >
                Thiết kế cho người tập nghiêm túc và huấn luyện viên
              </h2>
            </div>

            <div className="gymai-why-grid">
              {WHY_GYMAI.map((item) => (
                <article key={item.num} className="gymai-why-card">
                  <div className="gymai-why-card__num">{item.num}</div>
                  <h3 style={{ margin: "0 0 10px", fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em" }}>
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
          </div>
        </section>

        {/* Section 5: Apple / Linear / Awwwards 3-Step Sticky Scrollytelling */}
        <StickyScrollytelling />

        {/* Calm FAQ Accordion */}
        <section
          id="hoi-dap"
          style={{
            maxWidth: 860,
            width: "100%",
            margin: "0 auto",
            padding: "88px 24px 32px",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              style={{
                fontSize: 12,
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
                letterSpacing: "-0.03em",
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

        {/* Quiet Obsidian Studio Bottom CTA Card */}
        <section className="cta-full">
          <div className="cta-full__inner">
            <h2 className="cta-full__title">
              Sẵn sàng tập chuẩn hơn từ buổi hôm nay?
            </h2>
            <p className="cta-full__sub">
              Tạo tài khoản miễn phí để kiểm tra tư thế ngay trên trình duyệt, chấm lỗi từng nhịp
              tập và theo dõi sức mạnh tăng mỗi tuần.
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
            GymAI — Trợ lý kỹ thuật tập gym và đồng hành cùng huấn luyện viên.
          </span>
        </div>
      </footer>
    </div>
  );
}
