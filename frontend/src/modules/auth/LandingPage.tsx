import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { CountUpOnView } from "../../shared/components/CountUpOnView";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ScrollProgressNav } from "../../shared/components/ScrollProgressNav";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { InteractiveBiomechanicsLab } from "./InteractiveBiomechanicsLab";
import { StickyScrollytelling } from "./StickyScrollytelling";
import { StrengthCalculator } from "./StrengthCalculator";

const TRUST_STATS = [
  { target: 0, suffix: " video rời máy", label: "Xử lý trực tiếp trên trình duyệt" },
  { target: 3, suffix: " bài tập cốt lõi", label: "Squat, Bench Press & Deadlift" },
  { target: 2, suffix: " lớp kiểm tra", label: "AI chấm tự động & PT duyệt lại" },
  { target: 1, suffix: " câu ghi nhật ký", label: "Nói hoặc gõ tiếng Việt tự nhiên" },
];

const HERO_AI_PROMPTS = [
  {
    id: "start",
    prompt: "Tôi chưa biết gì về gym, bắt đầu sao?",
    answer:
      "Bắt đầu với 3 buổi toàn thân mỗi tuần, chọn tạ nhẹ để làm quen nhịp thở và quay 1 video Squat ngắn — GymAI sẽ đo góc khớp và chỉ bạn chỉnh từng bước an toàn.",
  },
  {
    id: "schedule",
    prompt: "Lên lịch 3 buổi/tuần cho người mới",
    answer:
      "Thứ 2 – Thứ 4 – Thứ 6 (45 phút/buổi): xen kẽ Squat, Bench Press và Deadlift ở mức 50–65% 1RM, nghỉ 90 giây giữa hiệp để cơ thể thích nghi vững chắc.",
  },
  {
    id: "squat-knee",
    prompt: "Tập Squat sao để không đau gối?",
    answer:
      "Mở nhẹ mũi chân 10°, dồn lực đều giữa lòng bàn chân và đẩy hai gối đi theo trục mũi chân. GymAI sẽ cảnh báo ngay khi góc đổ gối vượt ngưỡng 8°.",
  },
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
  const [activePromptId, setActivePromptId] = useState<string>(HERO_AI_PROMPTS[0].id);

  const activePrompt =
    HERO_AI_PROMPTS.find((item) => item.id === activePromptId) ?? HERO_AI_PROMPTS[0];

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
        {/* Website 2027 Full-Bleed Cinematic Hero */}
        <section id="tong-quan" className="gymai-hero-cinematic gymai-photo-dark-surface">
          <img
            src="/images/hero-squat.png"
            alt="Vận động viên thực hiện Squat với phân tích kỹ thuật GymAI"
            className="gymai-hero-cinematic__bg"
          />
          <div className="gymai-hero-cinematic__scrim" aria-hidden="true" />
          <div className="gymai-tech-grid" aria-hidden="true" />

          <div className="gymai-hero-cinematic__inner">
            <div className="gymai-hero-cinematic__layout">
              <div className="gymai-hero-cinematic__copy">
                <div className="gymai-hero-cinematic__eyebrow">
                  TRỢ LÝ KỸ THUẬT TẬP GYM &amp; HUẤN LUYỆN VIÊN
                </div>

                <h1 className="hs-title gymai-hero-cinematic__title">
                  <span className="hs-title__line1 gymai-text-shimmer">Tập đúng từng nhịp.</span>
                  <span className="hs-title__muted gymai-hero-cinematic__muted">
                    An toàn mỗi lần nâng tạ.
                  </span>
                </h1>

                <p className="gymai-hero-cinematic__sub">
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
                    <Button variant="secondary" size="lg" className="gymai-hero-cinematic__ghost">
                      Xem thử phân tích
                    </Button>
                  </a>
                </div>
              </div>

              {/* Website 2027 Floating AI Coach Card */}
              <aside
                className="gymai-hero-ai-card"
                aria-label="Trợ lý GymAI dành cho người mới bắt đầu"
              >
                <div className="gymai-hero-ai-card__head">
                  <span className="gymai-pulse-dot" aria-hidden="true" />
                  <span className="gymai-hero-ai-card__title">
                    Trợ lý GymAI · Dành cho người mới bắt đầu
                  </span>
                </div>

                <div className="gymai-hero-ai-card__chips" role="tablist" aria-label="Câu hỏi gợi ý">
                  {HERO_AI_PROMPTS.map((item) => {
                    const isSelected = item.id === activePrompt.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        className={`gymai-hero-ai-card__chip ${
                          isSelected ? "gymai-hero-ai-card__chip--active" : ""
                        }`}
                        onClick={() => setActivePromptId(item.id)}
                      >
                        {item.prompt}
                      </button>
                    );
                  })}
                </div>

                <div className="gymai-hero-ai-card__answer" aria-live="polite">
                  <div className="gymai-hero-ai-card__answer-label">Gợi ý từ GymAI</div>
                  <p className="gymai-hero-ai-card__answer-text">{activePrompt.answer}</p>
                </div>

                <div className="gymai-hero-ai-card__footer">
                  <span className="gymai-hero-ai-card__meta">Không cần cài app · Miễn phí</span>
                  <Link to="/register" className="gymai-hero-ai-card__cta">
                    Bắt đầu miễn phí →
                  </Link>
                </div>
              </aside>
            </div>

            {/* Quiet 4-Column Hairline Trust Strip */}
            <div className="gymai-hero-cinematic__trust">
              {TRUST_STATS.map((stat) => (
                <div key={stat.label}>
                  <div className="gymai-hero-cinematic__stat-val tabular-nums">
                    <CountUpOnView target={stat.target} suffix={stat.suffix} />
                  </div>
                  <div className="gymai-hero-cinematic__stat-label">{stat.label}</div>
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

        {/* Section 3b: Interactive 1RM Calculator */}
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

        {/* Section 5: 3-Step Sticky Scrollytelling */}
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
