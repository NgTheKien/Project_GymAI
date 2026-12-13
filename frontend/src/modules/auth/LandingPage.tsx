import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { CountUpOnView } from "../../shared/components/CountUpOnView";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ScrollProgressNav } from "../../shared/components/ScrollProgressNav";
import { StatusChip } from "../../shared/components/StatusChip";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { useAuth } from "./AuthContext";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { InteractiveBiomechanicsLab } from "./InteractiveBiomechanicsLab";
import { getHomeRouteForRole } from "./roleRoutes";
import { StickyScrollytelling } from "./StickyScrollytelling";
import { StrengthCalculator } from "./StrengthCalculator";

const TRUST_STATS = [
  { target: 0, suffix: " video rời máy", label: "Xử lý trực tiếp trên trình duyệt" },
  { target: 3, suffix: " bài tập cốt lõi", label: "Squat, Bench Press & Deadlift" },
  { target: 2, suffix: " lớp kiểm tra", label: "Rule Engine chấm & PT duyệt lại" },
  { target: 33, suffix: " điểm khớp 2D", label: "Tọa độ gọn nhẹ, không lưu video gốc" },
];

const HERO_SAMPLE_REPS = [
  { rep: 1, ok: true, depth: "92°" },
  { rep: 2, ok: true, depth: "94°" },
  { rep: 3, ok: false, depth: "101° · Gối đổ vào" },
  { rep: 4, ok: true, depth: "91°" },
  { rep: 5, ok: true, depth: "90°" },
] as const;

const WHY_GYMAI = [
  {
    num: "01",
    title: "Riêng tư tuyệt đối trên thiết bị",
    description:
      "Việc nhận diện 33 điểm khớp diễn ra ngay trên trình duyệt bằng MediaPipe Pose. Video và ảnh tập luyện gốc không bao giờ bị tải lên máy chủ.",
  },
  {
    num: "02",
    title: "Đo góc khớp minh bạch, giải thích rõ từng nhịp",
    description:
      "Thay vì chấm điểm mơ hồ, Rule Engine đo rõ góc gối, khuỷu tay, lưng dưới theo ngưỡng cố định và chỉ rõ nhịp nào đạt, nhịp nào cần chỉnh.",
  },
  {
    num: "03",
    title: "Ghi nhật ký tiếng Việt & theo dõi sức mạnh 1RM",
    description:
      "Ghi lại bài tập, mức tạ, số nhịp và RPE nhanh gọn trong khu vực hội viên, tự động ước tính 1RM theo công thức Epley qua từng tuần.",
  },
  {
    num: "04",
    title: "Huấn luyện viên đồng hành duyệt từng phiên",
    description:
      "Bạn có thể tự tập với phản hồi tức thì hoặc gửi khung xương 2D cho PT phụ trách xem lại, xác nhận và bổ sung nhận xét chuyên môn.",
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
    question: "PT duyệt kết quả AI như thế nào?",
    answer:
      "Khi hội viên đã được phân công PT, mỗi phiên phân tích sẽ ở trạng thái Chờ PT duyệt. PT xem lại khung xương 2D và nhận xét của hệ thống để xác nhận, chỉnh sửa hoặc từ chối.",
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number>(0);

  const userHome = user ? getHomeRouteForRole(user.role) : null;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <ScrollProgressNav />
      {/* Sticky Editorial Navbar */}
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
            {userHome ? (
              <Link to={userHome} className="gymai-nav-cta">
                <Button variant="primary" size="sm">
                  Vào trang của tôi →
                </Button>
              </Link>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {/* Website 2027 Editorial Full-Bleed Hero (Warm Black × Burgundy Rim × Cream Ink) */}
        <section id="tong-quan" className="gymai-hero-cinematic gymai-photo-dark-surface">
          <img
            src="/images/hero-burgundy.png"
            alt="Vận động viên thực hiện Squat trong studio ánh sáng burgundy với phân tích kỹ thuật GymAI"
            className="gymai-hero-cinematic__bg"
          />
          <div className="gymai-hero-cinematic__scrim" aria-hidden="true" />

          {/* Signature thin cream skeleton accent line */}
          <svg
            className="gymai-hero-skeleton-line"
            viewBox="0 0 420 260"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M36 42 L188 128 L122 228"
              stroke="#FFF0DC"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <circle cx="36" cy="42" r="4" fill="#FFF0DC" fillOpacity="0.55" />
            <circle cx="188" cy="128" r="5" fill="#D98E04" fillOpacity="0.85" />
            <circle cx="122" cy="228" r="4" fill="#FFF0DC" fillOpacity="0.55" />
          </svg>

          <div className="gymai-hero-cinematic__inner">
            <div className="gymai-hero-cinematic__layout">
              <div className="gymai-hero-cinematic__copy">
                <div className="gymai-hero-cinematic__eyebrow">
                  PHÂN TÍCH KỸ THUẬT TẬP GYM · AI &amp; HUẤN LUYỆN VIÊN
                </div>

                <h1 className="hs-title gymai-hero-cinematic__title">
                  <span className="hs-title__line1">Tập đúng từng nhịp.</span>
                  <span className="hs-title__muted gymai-hero-cinematic__muted">
                    Chuẩn xác mỗi lần nâng tạ.
                  </span>
                </h1>

                <p className="gymai-hero-cinematic__sub">
                  Chấm lỗi góc khớp từng rep cho Squat, Bench Press và Deadlift ngay trên trình
                  duyệt, có PT thật kiểm duyệt lại.
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
                  <Link to={userHome ?? "/register"}>
                    <Button variant="primary" size="lg">
                      {userHome ? "Vào trang của tôi →" : "Bắt đầu miễn phí"}
                    </Button>
                  </Link>
                  <a href="#bai-tap">
                    <Button variant="secondary" size="lg" className="gymai-hero-cinematic__ghost">
                      Xem thử phân tích
                    </Button>
                  </a>
                </div>
              </div>

              {/* Website 2027 Floating Real Product Result Card (replaces fake chatbot) */}
              <aside
                className="gymai-hero-result-card"
                aria-label="Ví dụ kết quả phân tích Squat của GymAI"
              >
                <div className="gymai-hero-result-card__head">
                  <div>
                    <div className="gymai-hero-result-card__kicker">KẾT QUẢ PHÂN TÍCH MẪU</div>
                    <div className="gymai-hero-result-card__title">Squat · 5 rep</div>
                  </div>
                  <StatusChip status="PENDING_REVIEW" />
                </div>

                <div className="gymai-hero-result-card__alert" role="note">
                  <span className="gymai-hero-result-card__alert-icon" aria-hidden="true">
                    !
                  </span>
                  <div>
                    <div className="gymai-hero-result-card__alert-title">
                      Rep 3: Gối đổ vào trong (10,4°)
                    </div>
                    <div className="gymai-hero-result-card__alert-sub">
                      Đẩy nhẹ gối theo hướng mũi chân khi lên khỏi đáy squat.
                    </div>
                  </div>
                </div>

                <div className="gymai-hero-result-card__reps" aria-label="Chi tiết 5 rep">
                  {HERO_SAMPLE_REPS.map((item) => (
                    <div
                      key={item.rep}
                      className={`gymai-hero-result-card__rep ${
                        item.ok
                          ? "gymai-hero-result-card__rep--ok"
                          : "gymai-hero-result-card__rep--warn"
                      }`}
                    >
                      <span className="tabular-nums">R{item.rep}</span>
                      <span className="gymai-hero-result-card__rep-val tabular-nums">
                        {item.ok ? item.depth : "Lệch"}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="gymai-hero-result-card__footer">
                  <span className="gymai-hero-result-card__meta">
                    Xử lý tại trình duyệt · Không lưu video
                  </span>
                  <Link
                    to={userHome ?? "/register"}
                    className="gymai-hero-result-card__cta"
                  >
                    {userHome ? "Phân tích ngay →" : "Thử với bài của bạn →"}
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
            <p
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                fontSize: 15,
                maxWidth: 620,
                lineHeight: 1.65,
              }}
            >
              Chuyển giữa Squat, Bench Press và Deadlift để xem GymAI đo góc khớp, bản đồ nhóm cơ
              chịu lực và gợi ý cách chỉnh form rõ ràng cho từng bài tập.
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

        {/* Section 4: Deep Burgundy Editorial Band (01–04) */}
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
                  <div className="gymai-why-card__num tabular-nums">{item.num}</div>
                  <h3
                    style={{
                      margin: "0 0 10px",
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7 }}>{item.description}</p>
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

        {/* Deep Burgundy Editorial Bottom CTA Card */}
        <section className="cta-full">
          <div className="cta-full__inner">
            <h2 className="cta-full__title">Sẵn sàng tập chuẩn hơn từ buổi hôm nay?</h2>
            <p className="cta-full__sub">
              Tạo tài khoản hội viên để kiểm tra tư thế ngay trên trình duyệt, chấm lỗi từng nhịp
              tập và nhận góp ý trực tiếp từ huấn luyện viên.
            </p>
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 12 }}>
              {userHome ? (
                <Link to={userHome} className="cta-full__btn">
                  Vào trang của tôi →
                </Link>
              ) : (
                <>
                  <Link to="/register" className="cta-full__btn">
                    Bắt đầu miễn phí
                  </Link>
                  <Link to="/login" className="cta-full__btn cta-full__btn--outline">
                    Đăng nhập tài khoản
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="gymai-landing-footer">
        <div className="gymai-landing-footer__inner">
          <div className="gymai-landing-footer__brand">
            <LogoWordmark size="sm" />
            <span className="gymai-landing-footer__copy">
              GymAI — Phân tích kỹ thuật tập gym bằng AI và đồng hành cùng huấn luyện viên.
            </span>
          </div>
          <div className="gymai-landing-footer__actions">
            <Link to="/login" className="gymai-landing-footer__link">
              Đăng nhập
            </Link>
            <Link to="/register" className="gymai-landing-footer__link">
              Đăng ký
            </Link>
            <button
              type="button"
              className="gymai-landing-footer__top"
              onClick={scrollToTop}
            >
              Lên đầu trang ↑
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
