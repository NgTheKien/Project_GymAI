import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { CountUpOnView } from "../../shared/components/CountUpOnView";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ScrollProgressNav } from "../../shared/components/ScrollProgressNav";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { LanguageToggle, useLocale, type Locale } from "../../shared/i18n/LocaleContext";
import { useAuth } from "./AuthContext";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { EquipmentAtlasSection } from "./EquipmentAtlasSection";
import { GymFlowSystemShowcase } from "./GymFlowSystemShowcase";
import { InteractiveBiomechanicsLab } from "./InteractiveBiomechanicsLab";
import { getHomeRouteForRole } from "./roleRoutes";
import { StickyScrollytelling } from "./StickyScrollytelling";

const COPY: Record<
  Locale,
  {
    nav: { demo: string; compare: string; oneRm: string; steps: string; faq: string };
    auth: { login: string; register: string; mySpace: string };
    hero: {
      eyebrow: string;
      line1: string;
      line2: string;
      sub: string;
      ctaPrimary: string;
      ctaSecondary: string;
      aiTitle: string;
      aiHide: string;
      aiShow: string;
      aiAnswerLabel: string;
      aiMeta: string;
      aiCta: string;
    };
    sections: {
      labEyebrow: string;
      labTitle: string;
      labSub: string;
      whyEyebrow: string;
      whyTitle: string;
      faqEyebrow: string;
      faqTitle: string;
      ctaTitle: string;
      ctaSub: string;
      backToTop: string;
    };
  }
> = {
  vi: {
    nav: {
      demo: "Xem thử",
      compare: "So sánh",
      oneRm: "Hệ thống",
      steps: "Quy trình",
      faq: "Hỏi đáp",
    },
    auth: {
      login: "Đăng nhập",
      register: "Bắt đầu miễn phí",
      mySpace: "Vào trang của tôi →",
    },
    hero: {
      eyebrow: "TRỢ LÝ KỸ THUẬT TẬP GYM & HUẤN LUYỆN VIÊN",
      line1: "Tập đúng từng nhịp.",
      line2: "An toàn mỗi lần nâng tạ.",
      sub: "Phân tích 33 điểm khớp trực tiếp trên trình duyệt cho Squat, Bench Press và Deadlift, theo dõi 1RM và nhận duyệt kết quả từ PT thật.",
      ctaPrimary: "Bắt đầu miễn phí",
      ctaSecondary: "Xem thử phân tích",
      aiTitle: "Trợ lý GymAI · Gợi ý nhanh",
      aiHide: "Ẩn",
      aiShow: "Trợ lý GymAI",
      aiAnswerLabel: "Gợi ý từ GymAI",
      aiMeta: "Không cần cài app · Miễn phí",
      aiCta: "Bắt đầu miễn phí →",
    },
    sections: {
      labEyebrow: "Trải nghiệm trực tiếp · Studio Motion",
      labTitle: "Chấm lỗi chuẩn xác từng nhịp",
      labSub:
        "Chuyển giữa Squat, Bench Press và Deadlift để xem GymAI quét mượt từng khớp, đo góc theo ngưỡng an toàn và hướng dẫn chỉnh form rõ ràng.",
      whyEyebrow: "Cam kết hệ thống",
      whyTitle: "Thiết kế cho người tập nghiêm túc và huấn luyện viên",
      faqEyebrow: "Câu hỏi thường gặp",
      faqTitle: "Giải đáp nhanh trước khi bắt đầu",
      ctaTitle: "Sẵn sàng tập chuẩn hơn từ buổi hôm nay?",
      ctaSub:
        "Tạo tài khoản hội viên để kiểm tra tư thế ngay trên trình duyệt, chấm lỗi từng nhịp tập và nhận góp ý trực tiếp từ huấn luyện viên.",
      backToTop: "Lên đầu trang ↑",
    },
  },
  en: {
    nav: {
      demo: "Live Lab",
      compare: "Compare",
      oneRm: "System",
      steps: "Workflow",
      faq: "FAQ",
    },
    auth: {
      login: "Sign in",
      register: "Start free",
      mySpace: "Go to my workspace →",
    },
    hero: {
      eyebrow: "AI GYM BIOMECHANICS & REAL PT REVIEW",
      line1: "Own every rep.",
      line2: "Lift safely with clarity.",
      sub: "Client-side 33-joint pose analysis for Squat, Bench Press and Deadlift, Epley 1RM tracking, and real Personal Trainer review.",
      ctaPrimary: "Start free",
      ctaSecondary: "Try live analysis",
      aiTitle: "GymAI Coach · Quick Guide",
      aiHide: "Hide",
      aiShow: "GymAI Coach",
      aiAnswerLabel: "GymAI Suggestion",
      aiMeta: "Browser-only · Free",
      aiCta: "Start free →",
    },
    sections: {
      labEyebrow: "Interactive Preview · Studio Motion",
      labTitle: "Joint-by-joint form diagnostics",
      labSub:
        "Switch between Squat, Bench Press and Deadlift to inspect smooth joint sweeps, biomechanical thresholds and actionable coaching cues.",
      whyEyebrow: "Built on real rules",
      whyTitle: "Engineered for dedicated lifters and real coaches",
      faqEyebrow: "Frequently asked questions",
      faqTitle: "Quick answers before you start",
      ctaTitle: "Ready to lift cleaner from today's session?",
      ctaSub:
        "Create a free member account to analyze posture in your browser, score every rep and track weekly strength progression.",
      backToTop: "Back to top ↑",
    },
  },
};

const TRUST_STATS_BY_LOCALE: Record<Locale, Array<{ target: number; suffix: string; label: string }>> = {
  vi: [
    { target: 0, suffix: " video rời máy", label: "MediaPipe Pose chạy ngay trên trình duyệt" },
    { target: 3, suffix: " bài tập cốt lõi", label: "Squat, Bench Press & Deadlift" },
    { target: 2, suffix: " lớp kiểm tra", label: "Rule Engine chấm & PT thật duyệt lại" },
    { target: 33, suffix: " điểm khớp 2D", label: "Chỉ lưu tọa độ nhẹ, bảo mật video gốc" },
  ],
  en: [
    { target: 0, suffix: " raw uploads", label: "MediaPipe Pose runs in your browser" },
    { target: 3, suffix: " core lifts", label: "Squat, Bench Press & Deadlift" },
    { target: 2, suffix: " review layers", label: "Rule Engine scoring & real PT review" },
    { target: 33, suffix: " 2D joints", label: "Lightweight coordinates only, raw video private" },
  ],
};

const WHY_GYMAI_BY_LOCALE: Record<Locale, Array<{ num: string; title: string; description: string }>> = {
  vi: [
    {
      num: "01",
      title: "Riêng tư tuyệt đối trên thiết bị",
      description:
        "Nhận diện 33 điểm khớp diễn ra trực tiếp trên trình duyệt. Video và ảnh tập luyện gốc không bao giờ rời khỏi máy hay bị tải lên máy chủ.",
    },
    {
      num: "02",
      title: "Đo góc khớp minh bạch bằng Rule Engine",
      description:
        "Thay vì chấm điểm cảm tính, hệ thống đo rõ góc gối, khuỷu tay, lưng dưới theo ngưỡng cố định và giải thích cụ thể từng nhịp cần chỉnh.",
    },
    {
      num: "03",
      title: "Ghi buổi tập nhanh & tính 1RM tự động",
      description:
        "Lưu bài tập, mức tạ, số nhịp và RPE gọn gàng trong hồ sơ hội viên, tự động ước tính 1RM theo công thức Epley để theo dõi tiến bộ hàng tuần.",
    },
    {
      num: "04",
      title: "Huấn luyện viên đồng hành duyệt từng phiên",
      description:
        "Hội viên chưa có PT được duyệt tự động tức thì; khi đã phân công PT, huấn luyện viên xem lại khung xương 2D để xác nhận hoặc góp ý chuyên sâu.",
    },
  ],
  en: [
    {
      num: "01",
      title: "100% On-Device Video Privacy",
      description:
        "All 33-joint pose detection runs inside your browser. Raw workout photos and videos never leave your device or get uploaded to any server.",
    },
    {
      num: "02",
      title: "Transparent Rule Engine Angles",
      description:
        "Instead of opaque black-box scores, GymAI measures exact knee, elbow, and torso angles against biomechanical thresholds for every rep.",
    },
    {
      num: "03",
      title: "Fast Workout Logging & Auto 1RM",
      description:
        "Log exercises, loads, reps, and RPE cleanly in your member profile with automatic Epley 1RM tracking and weekly progression.",
    },
    {
      num: "04",
      title: "Real Personal Trainer Co-Review",
      description:
        "Members without an assigned PT get instant auto-approval; assigned trainers replay 2D skeletons to verify or annotate technique cues.",
    },
  ],
};

const FAQ_ITEMS_BY_LOCALE: Record<Locale, Array<{ question: string; answer: string }>> = {
  vi: [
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
      question: "PT duyệt kết quả phân tích AI như thế nào?",
      answer:
        "Khi đã có PT phụ trách, phiên tập sẽ ở trạng thái Chờ PT duyệt. PT xem lại khung xương 2D và chỉ số góc khớp để Xác nhận, Chỉnh sửa hoặc Từ chối kèm ghi chú.",
    },
  ],
  en: [
    {
      question: "Is my workout video uploaded to the server?",
      answer:
        "No. Skeleton extraction runs locally in your browser. Only lightweight 2D joint coordinates are stored for analysis and coach review.",
    },
    {
      question: "Which exercises does GymAI analyze?",
      answer:
        "GymAI specializes in standing posture assessment plus the 3 foundational compound lifts: Squat, Bench Press, and Deadlift.",
    },
    {
      question: "What if I do not have an assigned Personal Trainer yet?",
      answer:
        "You still get full Rule Engine fault detection, workout logging, and weekly 1RM tracking. Your sessions are automatically approved right away.",
    },
    {
      question: "How does a trainer review AI analysis results?",
      answer:
        "When a PT is assigned, sessions enter Pending Review. Your coach replays the 2D skeleton and joint metrics to Approve, Revise, or Reject with feedback.",
    },
  ],
};

export function LandingPage() {
  const { user } = useAuth();
  const { locale } = useLocale();
  const t = COPY[locale];

  const [openFaq, setOpenFaq] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const userHome = user ? getHomeRouteForRole(user.role) : null;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <ScrollProgressNav />
      {/* Sticky Obsidian Navbar (GymFlow-inspired controls: VI/EN + Sun/Moon + Hamburger Esc) */}
      <header className="gymai-landing-header">
        <div className="gymai-landing-header__inner">
          <Link to="/" onClick={() => setMobileMenuOpen(false)}>
            <LogoWordmark size="md" />
          </Link>

          <nav className="gymai-landing-links" aria-label="Điều hướng trang chủ">
            <a href="#bai-tap">{t.nav.demo}</a>
            <a href="#so-sanh">{t.nav.compare}</a>
            <a href="#tinh-1rm">{t.nav.oneRm}</a>
            <a href="#quy-trinh">{t.nav.steps}</a>
            <a href="#hoi-dap">{t.nav.faq}</a>
            <Link to="/atlas">Thư viện</Link>
          </nav>

          <div className="gymai-landing-actions">
            <LanguageToggle />
            <ThemeToggle />
            {userHome ? (
              <Link to={userHome} className="gymai-nav-cta">
                <Button variant="primary" size="sm">
                  {t.auth.mySpace}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="gymai-nav-login">
                  <Button variant="ghost" size="sm">
                    {t.auth.login}
                  </Button>
                </Link>
                <Link to="/register" className="gymai-nav-cta">
                  <Button variant="primary" size="sm">
                    {t.auth.register}
                  </Button>
                </Link>
              </>
            )}
            <button
              type="button"
              className="gymai-hamburger-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="gymai-mobile-nav-drawer"
              aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu điều hướng"}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="gymai-mobile-nav-drawer"
            className="gymai-mobile-drawer"
            aria-label="Menu di động"
          >
            <a href="#bai-tap" onClick={() => setMobileMenuOpen(false)}>
              {t.nav.demo}
            </a>
            <a href="#so-sanh" onClick={() => setMobileMenuOpen(false)}>
              {t.nav.compare}
            </a>
            <a href="#tinh-1rm" onClick={() => setMobileMenuOpen(false)}>
              {t.nav.oneRm}
            </a>
            <a href="#quy-trinh" onClick={() => setMobileMenuOpen(false)}>
              {t.nav.steps}
            </a>
            <a href="#hoi-dap" onClick={() => setMobileMenuOpen(false)}>
              {t.nav.faq}
            </a>
            <Link to="/atlas" onClick={() => setMobileMenuOpen(false)}>
              {locale === "en" ? "Exercise Atlas" : "Thư viện bài tập"}
            </Link>
            <div className="gymai-mobile-drawer__cta">
              {userHome ? (
                <Link to={userHome} onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="md" fullWidth>
                    {t.auth.mySpace}
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" size="md" fullWidth>
                      {t.auth.login}
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" size="md" fullWidth>
                      {t.auth.register}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main style={{ flex: 1 }}>
        {/* Website 2027 Full-Bleed Cinematic Hero */}
        <section id="tong-quan" className="gymai-hero-cinematic gymai-photo-dark-surface">
          <img
            src="/images/hero-focus.jpg"
            alt="Vận động viên dưới ánh sáng studio GymAI"
            className="gymai-hero-cinematic__bg gymai-hero-cinematic__bg--crisp"
          />
          <div
            className="gymai-hero-cinematic__scrim gymai-hero-cinematic__scrim--crisp"
            aria-hidden="true"
          />
          <div className="gymai-tech-grid" aria-hidden="true" />

          <div className="gymai-hero-cinematic__inner">
            <div
              className={`gymai-hero-cinematic__layout ${
                "gymai-hero-cinematic__layout--wide"
              }`.trim()}
            >
              <div className="gymai-hero-cinematic__copy">
                <div className="gymai-hero-cinematic__eyebrow">{t.hero.eyebrow}</div>

                <h1 className="hs-title gymai-hero-cinematic__title">
                  <span className="hs-title__line1 gymai-text-shimmer">{t.hero.line1}</span>
                  <span className="hs-title__muted gymai-hero-cinematic__muted">
                    {t.hero.line2}
                  </span>
                </h1>

                <p className="gymai-hero-cinematic__sub">{t.hero.sub}</p>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
                  <Link to={userHome ?? "/register"}>
                    <Button variant="primary" size="lg">
                      {userHome ? t.auth.mySpace : t.hero.ctaPrimary}
                    </Button>
                  </Link>
                  <a href="#bai-tap">
                    <Button variant="secondary" size="lg" className="gymai-hero-cinematic__ghost">
                      {t.hero.ctaSecondary}
                    </Button>
                  </a>
                </div>
              </div>
            </div>

            {/* Modern Animated 4-Column Trust Strip (100% real system facts) */}
            <div className="gymai-hero-cinematic__trust gymai-trust-glide">
              {TRUST_STATS_BY_LOCALE[locale].map((stat, index) => (
                <div
                  key={stat.label}
                  className="gymai-trust-card"
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <div className="gymai-hero-cinematic__stat-val tabular-nums">
                    <CountUpOnView target={stat.target} suffix={stat.suffix} />
                  </div>
                  <div className="gymai-hero-cinematic__stat-label">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Biomechanics Lab (Studio Motion) */}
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
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 8,
              }}
            >
              {t.sections.labEyebrow}
            </div>
            <h2
              style={{
                margin: "0 0 10px",
                fontSize: "clamp(26px, 3.4vw, 38px)",
                fontWeight: 600,
                letterSpacing: "-0.03em",
              }}
            >
              {t.sections.labTitle}
            </h2>
            <p
              style={{
                margin: 0,
                color: "var(--text-secondary)",
                fontSize: 15,
                maxWidth: 640,
                lineHeight: 1.65,
              }}
            >
              {t.sections.labSub}
            </p>
          </div>

          <InteractiveBiomechanicsLab />
        </section>

        {/* Section 3: Live-Telemetry Before / After Comparison */}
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

        {/* Section 3a: GymATLAS-style Equipment & Setup Directory (3 Core Exercises) */}
        <EquipmentAtlasSection />

        {/* Section 3b: GymFlow 3-Role System & Biomechanics Showcase */}
        <section
          id="tinh-1rm"
          className="gf-landing-section"
        >
          <GymFlowSystemShowcase />
        </section>

        {/* Section 4: Inverted Gallery Editorial Band (01–04) */}
        <section id="ly-do" className="gymai-band-inverted">
          <div className="gymai-band-inverted__inner">
            <div style={{ marginBottom: 36 }}>
              <div className="gymai-band-inverted__eyebrow">{t.sections.whyEyebrow}</div>
              <h2
                style={{
                  margin: 0,
                  fontSize: "clamp(26px, 3.4vw, 38px)",
                  fontWeight: 600,
                  letterSpacing: "-0.03em",
                }}
              >
                {t.sections.whyTitle}
              </h2>
            </div>

            <div className="gymai-why-grid">
              {WHY_GYMAI_BY_LOCALE[locale].map((item) => (
                <article key={item.num} className="gymai-why-card">
                  <div className="gymai-why-card__num">{item.num}</div>
                  <h3
                    style={{
                      margin: "0 0 10px",
                      fontSize: 18,
                      fontWeight: 600,
                      letterSpacing: "-0.02em",
                    }}
                  >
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
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 8,
              }}
            >
              {t.sections.faqEyebrow}
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: "clamp(26px, 3.4vw, 34px)",
                fontWeight: 600,
                letterSpacing: "-0.03em",
              }}
            >
              {t.sections.faqTitle}
            </h2>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {FAQ_ITEMS_BY_LOCALE[locale].map((item, idx) => {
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
                        fontWeight: 600,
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

        {/* Full-Width Bottom CTA */}
        <section className="cta-full">
          <div className="cta-full__inner">
            <h2 className="cta-full__title">{t.sections.ctaTitle}</h2>
            <p className="cta-full__sub">{t.sections.ctaSub}</p>
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 12 }}>
              {userHome ? (
                <Link to={userHome} className="cta-full__btn">
                  {t.auth.mySpace}
                </Link>
              ) : (
                <>
                  <Link to="/register" className="cta-full__btn">
                    {t.auth.register}
                  </Link>
                  <Link to="/login" className="cta-full__btn cta-full__btn--outline">
                    {t.auth.login}
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Complete 4-Column Footer (GymFlow parity) */}
      <footer className="gymai-rich-footer">
        <div className="gymai-rich-footer__grid">
          <div>
            <LogoWordmark size="sm" />
            <p className="gymai-rich-footer__desc">
              {locale === "en"
                ? "Browser-native AI gym biomechanics platform paired with real certified Personal Trainers."
                : "Hệ thống phân tích kỹ thuật tập gym bằng AI trên trình duyệt, đồng hành cùng huấn luyện viên thật."}
            </p>
          </div>

          <div>
            <div className="gymai-rich-footer__heading">{locale === "en" ? "Explore" : "Khám phá"}</div>
            <ul className="gymai-rich-footer__list">
              <li>
                <a href="#bai-tap">{t.nav.demo}</a>
              </li>
              <li>
                <a href="#so-sanh">{t.nav.compare}</a>
              </li>
              <li>
                <a href="#tinh-1rm">{t.nav.oneRm}</a>
              </li>
              <li>
                <a href="#quy-trinh">{t.nav.steps}</a>
              </li>
            </ul>
          </div>

          <div>
            <div className="gymai-rich-footer__heading">{locale === "en" ? "Account" : "Tài khoản"}</div>
            <ul className="gymai-rich-footer__list">
              <li>
                <Link to="/login">{t.auth.login}</Link>
              </li>
              <li>
                <Link to="/register">{t.auth.register}</Link>
              </li>
              <li>
                <a href="#hoi-dap">{t.nav.faq}</a>
              </li>
            </ul>
          </div>

          <div>
            <div className="gymai-rich-footer__heading">
              {locale === "en" ? "Privacy & Scope" : "Quyền riêng tư & Phạm vi"}
            </div>
            <ul className="gymai-rich-footer__list">
              <li>{locale === "en" ? "100% client-side MediaPipe processing" : "Xử lý 100% MediaPipe tại thiết bị"}</li>
              <li>{locale === "en" ? "Zero raw photos or videos stored" : "Không lưu ảnh & video gốc"}</li>
              <li>
                {locale === "en"
                  ? "Training guidance only, not medical advice"
                  : "Chỉ mang tính tham khảo tập luyện, không thay thế tư vấn y tế"}
              </li>
            </ul>
          </div>
        </div>

        <div className="gymai-rich-footer__bottom">
          <span>© 2026 GymAI — Squat · Bench Press · Deadlift</span>
          <button type="button" className="gymai-back-top-btn" onClick={scrollToTop}>
            {t.sections.backToTop}
          </button>
        </div>
      </footer>
    </div>
  );
}
