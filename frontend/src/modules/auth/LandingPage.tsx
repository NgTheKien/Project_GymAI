import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { CountUpOnView } from "../../shared/components/CountUpOnView";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ScrollProgressNav } from "../../shared/components/ScrollProgressNav";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { LanguageToggle, useLocale, type Locale } from "../../shared/i18n/LocaleContext";
import { apiRequest } from "../../shared/api/httpClient";
import { useAuth } from "./AuthContext";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { EquipmentAtlasSection } from "./EquipmentAtlasSection";
import { InteractiveBiomechanicsLab } from "./InteractiveBiomechanicsLab";
import { getHomeRouteForRole } from "./roleRoutes";
import { StickyScrollytelling } from "./StickyScrollytelling";
import { StrengthCalculator } from "./StrengthCalculator";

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
      oneRm: "Tính 1RM",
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
      oneRm: "1RM Calc",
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

const TRUST_STATS = [
  { target: 0, suffix: " video rời máy", label: "MediaPipe Pose chạy ngay trên trình duyệt" },
  { target: 3, suffix: " bài tập cốt lõi", label: "Squat, Bench Press & Deadlift" },
  { target: 2, suffix: " lớp kiểm tra", label: "Rule Engine chấm & PT thật duyệt lại" },
  { target: 33, suffix: " điểm khớp 2D", label: "Chỉ lưu tọa độ nhẹ, bảo mật video gốc" },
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
      "Mở nhẹ mũi chân 10°, dồn lực đều giữa lòng bàn chân và đẩy hai gối đi theo trục mũi chân. Rule Engine cảnh báo ngay khi góc đổ gối vượt ngưỡng 8°.",
  },
];

const WHY_GYMAI = [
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
    question: "PT duyệt kết quả phân tích AI như thế nào?",
    answer:
      "Khi đã có PT phụ trách, phiên tập sẽ ở trạng thái Chờ PT duyệt. PT xem lại khung xương 2D và chỉ số góc khớp để Xác nhận, Chỉnh sửa hoặc Từ chối kèm ghi chú.",
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const { locale } = useLocale();
  const t = COPY[locale];

  const [openFaq, setOpenFaq] = useState<number>(0);
  const [activePromptId, setActivePromptId] = useState<string>(HERO_AI_PROMPTS[0].id);
  const [showAiCard, setShowAiCard] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [groundedQuestion, setGroundedQuestion] = useState<string>("");
  const [groundedAnswer, setGroundedAnswer] = useState<string | null>(null);
  const [askingGrounded, setAskingGrounded] = useState<boolean>(false);

  const askPersonalAssistant = async (questionText: string) => {
    if (!questionText.trim()) return;
    setAskingGrounded(true);
    try {
      const res = await apiRequest<{ answer: string; grounded: boolean }>("/api/v1/assistant/ask", {
        method: "POST",
        body: JSON.stringify({ question: questionText.trim() }),
      });
      if (res.data?.answer) {
        setGroundedAnswer(res.data.answer);
      }
    } catch {
      setGroundedAnswer("Không thể kết nối Trợ lý cá nhân hóa lúc này. Hãy vào Trang của tôi để xem chi tiết.");
    } finally {
      setAskingGrounded(false);
    }
  };

  const userHome = user ? getHomeRouteForRole(user.role) : null;
  const activePrompt =
    HERO_AI_PROMPTS.find((item) => item.id === activePromptId) ?? HERO_AI_PROMPTS[0];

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
              Thư viện &amp; Lịch tập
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
                showAiCard ? "" : "gymai-hero-cinematic__layout--wide"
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
                  {!showAiCard && (
                    <button
                      type="button"
                      className="gymai-ai-reopen-btn"
                      onClick={() => setShowAiCard(true)}
                    >
                      <span className="gymai-pulse-dot" aria-hidden="true" />
                      <span>{t.hero.aiShow}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Toggleable Floating AI Coach Card */}
              {showAiCard && (
                <aside
                  className="gymai-hero-ai-card"
                  aria-label="Trợ lý GymAI dành cho người mới bắt đầu"
                >
                  <div className="gymai-hero-ai-card__head gymai-hero-ai-card__head--between">
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className="gymai-pulse-dot" aria-hidden="true" />
                      <span className="gymai-hero-ai-card__title">{t.hero.aiTitle}</span>
                    </div>
                    <button
                      type="button"
                      className="gymai-hero-ai-card__hide-btn"
                      onClick={() => setShowAiCard(false)}
                      aria-label="Ẩn hộp Trợ lý GymAI"
                    >
                      {t.hero.aiHide} ✕
                    </button>
                  </div>

                  <div
                    className="gymai-hero-ai-card__chips"
                    role="tablist"
                    aria-label="Câu hỏi gợi ý"
                  >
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
                    <div className="gymai-hero-ai-card__answer-label">
                      {user?.role === "MEMBER"
                        ? askingGrounded
                          ? "Đang truy xuất dữ liệu thật..."
                          : "Dữ liệu thật từ GymAI"
                        : t.hero.aiAnswerLabel}
                    </div>
                    <p className="gymai-hero-ai-card__answer-text">
                      {user?.role === "MEMBER"
                        ? groundedAnswer ??
                          "Bấm hỏi nhanh bên dưới để Trợ lý phân tích trực tiếp 1RM Epley, lịch sử rep lỗi và cảnh báo của bạn."
                        : activePrompt.answer}
                    </p>
                  </div>

                  {user?.role === "MEMBER" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div className="gymai-hero-ai-card__chips">
                        {[
                          "Tuần này tôi tập thế nào?",
                          "Lỗi Squat gần nhất của tôi là gì?",
                          "Chỉ số 1RM Epley và cảnh báo hiện tại?",
                        ].map((qText) => (
                          <button
                            key={qText}
                            type="button"
                            className="gymai-hero-ai-card__chip"
                            onClick={() => {
                              setGroundedQuestion(qText);
                              void askPersonalAssistant(qText);
                            }}
                          >
                            {qText}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void askPersonalAssistant(groundedQuestion);
                        }}
                        style={{ display: "flex", gap: 6 }}
                      >
                        <input
                          type="text"
                          className="gymai-input"
                          placeholder="Hỏi về 1RM, lỗi rep, cảnh báo..."
                          value={groundedQuestion}
                          onChange={(e) => setGroundedQuestion(e.target.value)}
                          style={{ padding: "8px 10px", fontSize: 12 }}
                        />
                        <Button type="submit" variant="primary" size="sm" loading={askingGrounded}>
                          Hỏi
                        </Button>
                      </form>
                    </div>
                  )}

                  <div className="gymai-hero-ai-card__footer">
                    <span className="gymai-hero-ai-card__meta">{t.hero.aiMeta}</span>
                    <Link to={userHome ?? "/register"} className="gymai-hero-ai-card__cta">
                      {userHome ? t.auth.mySpace : t.hero.aiCta}
                    </Link>
                  </div>
                </aside>
              )}
            </div>

            {/* Modern Animated 4-Column Trust Strip (100% real system facts) */}
            <div className="gymai-hero-cinematic__trust gymai-trust-glide">
              {TRUST_STATS.map((stat, index) => (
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

        {/* Section 3b: Apple Fitness / Tonal-style 1RM Calculator */}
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
              {WHY_GYMAI.map((item) => (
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
              Hệ thống phân tích kỹ thuật tập gym bằng AI trên trình duyệt, đồng hành cùng huấn
              luyện viên thật.
            </p>
          </div>

          <div>
            <div className="gymai-rich-footer__heading">Khám phá</div>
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
            <div className="gymai-rich-footer__heading">Tài khoản</div>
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
            <div className="gymai-rich-footer__heading">Quyền riêng tư &amp; Liên hệ</div>
            <ul className="gymai-rich-footer__list">
              <li>Xử lý 100% MediaPipe tại thiết bị</li>
              <li>Không lưu ảnh &amp; video gốc</li>
              <li>Chỉ mang tính tham khảo tập luyện, không thay thế tư vấn y tế</li>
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
