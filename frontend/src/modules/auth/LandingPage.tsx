import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { LanguageToggle, useLocale, type Locale } from "../../shared/i18n/LocaleContext";
import { BlurReveal, CircularStampBadge } from "../../shared/ui/MotionPrimitives";
import { InlineLogChips } from "../workout/InlineLogChips";
import { useAuth } from "./AuthContext";
import { EquipmentAtlasSection } from "./EquipmentAtlasSection";
import { ForgeTrainingKitSection } from "./ForgeTrainingKitSection";
import { InteractiveBiomechanicsLab } from "./InteractiveBiomechanicsLab";
import { getHomeRouteForRole } from "./roleRoutes";

const FAQ_ITEMS_BY_LOCALE: Record<Locale, Array<{ q: string; a: string }>> = {
  vi: [
    {
      q: "Video và ảnh tập luyện của tôi có bị tải lên máy chủ không?",
      a: "Không. MediaPipe Pose trích xuất 33 điểm khớp trực tiếp trên trình duyệt của bạn. Máy chủ chỉ lưu tọa độ khung xương 2D gọn nhẹ để chấm kỹ thuật và cho PT xem lại.",
    },
    {
      q: "GymAI hỗ trợ chấm kỹ thuật chi tiết cho những bài tập nào?",
      a: "Hệ thống Rule Engine chấm tự động từng rep cho 3 bài cốt lõi: Squat, Bench Press và Deadlift (4 nhóm lỗi: độ sâu, chụm gối, cong lưng, lệch trục), đồng thời có thư viện 57 bài tập theo 13 loại dụng cụ.",
    },
    {
      q: "Kết quả AI có được huấn luyện viên thật kiểm tra lại không?",
      a: "Có. Nếu tài khoản đã gắn PT phụ trách, phiên phân tích và nhật ký sẽ chuyển sang hàng đợi để PT xem khung xương 2D và xác nhận hoặc chỉnh góp ý trực tiếp.",
    },
    {
      q: "Ghi nhật ký tập luyện mất bao lâu sau mỗi buổi?",
      a: "Chỉ cần nhập một câu tiếng Việt tự nhiên (ví dụ: 'Squat 80kg 3 hiệp 5 cái RPE 8'). Hệ thống tự tách từng hiệp, ước tính 1RM Epley và cập nhật biểu đồ tiến độ.",
    },
  ],
  en: [
    {
      q: "Are my raw workout videos or photos uploaded to a server?",
      a: "No. MediaPipe Pose extracts 33 landmarks locally inside your browser. Only lightweight 2D joint coordinates are sent for scoring and coach playback.",
    },
    {
      q: "Which exercises receive rep-by-rep biomechanical scoring?",
      a: "The Rule Engine scores Squat, Bench Press, and Deadlift across 4 fault criteria (depth, knee valgus, back rounding, asymmetry), alongside a 57-exercise library across 13 equipment types.",
    },
    {
      q: "Does a real coach review AI analysis results?",
      a: "Yes. When a Personal Trainer is assigned, your 2D skeleton replay and logs enter their review queue for human verification and coaching notes.",
    },
    {
      q: "How fast is workout logging after a session?",
      a: "Type one natural sentence (e.g., 'Squat 80kg 3 sets 5 reps RPE 8'). GymAI parses each set, computes Epley 1RM automatically, and updates your progression chart.",
    },
  ],
};

export function LandingPage() {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const reduced = useReducedMotion();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([0]);
  const [demoLogText, setDemoLogText] = useState<string>("Squat 80kg 3 hiệp 5 cái RPE 8");

  const selectJourneyStep = (idx: number) => {
    setActiveStep(idx);
    setCompletedSteps((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  };

  const progressPct = Math.round(((activeStep + 1) / 3) * 100);

  const workspaceRoute = user ? getHomeRouteForRole(user.role) : "/login";

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { href: "#lab", label: "Lab" },
    { href: "#dung-cu", label: t("Dụng cụ", "Equipment") },
    { href: "#quy-trinh", label: t("Quy trình", "Workflow") },
    { href: "#hoi-dap", label: t("Hỏi đáp", "FAQ") },
  ];

  const faqItems = FAQ_ITEMS_BY_LOCALE[locale];

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-canvas)", color: "var(--ink-primary)" }}>
      {/* Beat 1A — Apple-style Sticky 56px Top Nav */}
      <header
        className="sticky top-0 z-40 w-full border-b"
        style={{
          height: 56,
          background: "var(--bg-header)",
          borderColor: "var(--border-hairline)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <div
          className="h-full mx-auto px-6 flex items-center justify-between gap-4"
          style={{ maxWidth: 1280 }}
        >
          <Link to="/" aria-label="GymAI Home" className="inline-flex items-center shrink-0">
            <LogoWordmark size="sm" />
          </Link>

          <nav
            className="hidden md:flex items-center gap-7"
            aria-label={t("Điều hướng trang chủ", "Main navigation")}
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium"
                style={{
                  color: "var(--ink-secondary)",
                  transition: "color var(--ease-ui)",
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <LanguageToggle />
            <Link
              to={workspaceRoute}
              data-volt-btn="true"
              className="hidden sm:inline-flex items-center justify-center text-sm font-medium rounded-md px-3.5"
              style={{
                height: 36,
                background: "var(--btn-primary)",
                color: "var(--btn-primary-ink)",
                transition: "background-color var(--ease-ui)",
                whiteSpace: "nowrap",
              }}
            >
              {t("Vào không gian tập →", "Open workspace →")}
            </Link>

            <button
              type="button"
              className="md:hidden inline-flex items-center justify-center rounded-md border px-2.5 text-sm font-medium"
              style={{
                height: 34,
                minHeight: 34,
                borderColor: "var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--ink-primary)",
              }}
              aria-expanded={mobileMenuOpen}
              aria-controls="gymai-landing-mobile-nav"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? "×" : "Menu"}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            id="gymai-landing-mobile-nav"
            className="md:hidden border-b px-6 py-4 flex flex-col gap-3"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium py-1.5"
                style={{ color: "var(--ink-primary)" }}
              >
                {item.label}
              </a>
            ))}
            <Link
              to={workspaceRoute}
              data-volt-btn="true"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center text-sm font-medium rounded-md px-4 py-2.5 mt-1"
              style={{
                background: "var(--btn-primary)",
                color: "var(--btn-primary-ink)",
              }}
            >
              {t("Vào không gian tập →", "Open workspace →")}
            </Link>
          </div>
        )}
      </header>

      <main>
        {/* Beat 1B — Full-Bleed Architectural Studio Hero + Frosted Bottom-Left Card */}
        <section
          id="tong-quan"
          className="relative w-full overflow-hidden flex items-end min-h-[78vh] mb-12 md:mb-16"
          style={{
            background: "var(--bg-canvas)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <img
            src="/images/hero-studio-warm.webp"
            alt={t("Phòng tập GymAI ánh sáng tự nhiên tối giản", "Minimalist natural-light GymAI strength studio")}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, rgba(16,16,15,0.68) 0%, rgba(16,16,15,0.34) 55%, rgba(16,16,15,0.12) 100%)",
            }}
          />

          <div className="relative z-10 w-full mx-auto px-4 sm:px-6 pt-24 pb-8 md:pb-12" style={{ maxWidth: 1280 }}>
            <div
              className="relative rounded-3xl border p-6 sm:p-8 md:p-10 backdrop-blur-md"
              style={{
                maxWidth: 660,
                background: "color-mix(in srgb, var(--bg-surface) 84%, transparent)",
                borderColor: "var(--border-strong)",
              }}
            >
              <div className="hidden sm:block absolute top-5 right-5">
                <CircularStampBadge
                  size={74}
                  tone="dark"
                  text={t(
                    "33 KHỚP • KHÔNG TẢI VIDEO • GYMAI LAB • ",
                    "33 JOINTS • ZERO RAW UPLOAD • GYMAI LAB • "
                  )}
                />
              </div>
              <BlurReveal
                as="h1"
                text={t(
                  "Phân tích kỹ thuật tập gym chính xác đến từng khớp.",
                  "Precision gym biomechanics down to every joint."
                )}
                style={{
                  margin: "0 0 16px",
                  paddingRight: "clamp(0px, 6vw, 76px)",
                  fontSize: "clamp(30px, 4.4vw, 50px)",
                  fontWeight: 600,
                  lineHeight: 1.06,
                  letterSpacing: "-0.025em",
                  color: "var(--ink-primary)",
                }}
              />

              <p
                style={{
                  margin: "0 0 24px",
                  fontSize: "clamp(15px, 1.4vw, 17px)",
                  lineHeight: 1.55,
                  fontWeight: 400,
                  color: "var(--ink-secondary)",
                  maxWidth: 560,
                }}
              >
                {t(
                  "Chấm lỗi từng nhịp Squat, Bench Press và Deadlift ngay trên trình duyệt không tải video gốc, kết hợp nhật ký 1RM và xác nhận từ huấn luyện viên.",
                  "Score every Squat, Bench Press, and Deadlift rep locally in your browser without uploading raw video, paired with Epley 1RM tracking and coach verification."
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={user ? workspaceRoute : "/register"}
                  data-volt-btn="true"
                  className="inline-flex items-center justify-center text-sm font-medium rounded-xl px-5"
                  style={{
                    height: 44,
                    background: "var(--btn-primary)",
                    color: "var(--btn-primary-ink)",
                    transition: "background-color var(--ease-ui)",
                  }}
                >
                  {user
                    ? t("Vào không gian tập →", "Open workspace →")
                    : t("Bắt đầu miễn phí →", "Start free →")}
                </Link>

                <a
                  href="#lab"
                  className="group inline-flex items-center justify-center gap-2.5 text-sm font-medium rounded-xl pl-4 pr-2.5 border"
                  style={{
                    height: 44,
                    background: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                    color: "var(--ink-primary)",
                    transition: "background-color var(--ease-ui), border-color var(--ease-ui)",
                  }}
                >
                  <span>{t("Xem phòng Lab 3D", "Explore 3D Lab")}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center rounded-full border transition-transform duration-200 group-hover:translate-x-1"
                    style={{
                      width: 26,
                      height: 26,
                      borderColor: "var(--border-strong)",
                      fontSize: 13,
                    }}
                  >
                    →
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Beat 2 — Single Dark Carbon & Volt Interactive Lab Stage */}
        <section
          id="lab"
          className="w-full mx-auto px-6 pb-16 md:pb-20"
          style={{ maxWidth: 1280 }}
        >
          <InteractiveBiomechanicsLab />
        </section>

        {/* Beat 2B — Forge Interactive Training-Kit Builder */}
        <ForgeTrainingKitSection />

        {/* Beat 3 — Pentagram 2-Column Equipment Directory */}
        <EquipmentAtlasSection />

        {/* Beat 4A — Interactive 3-Step Real Workout Journey (Duolingo Spring Progress + Notion Live Chips) */}
        <section
          id="quy-trinh"
          className="w-full mx-auto px-6 py-16 md:py-20 border-t"
          style={{ maxWidth: 1280, borderColor: "var(--border-hairline)" }}
        >
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div style={{ maxWidth: 640 }}>
              <h2
                style={{
                  margin: "0 0 8px",
                  fontSize: "clamp(24px, 3vw, 32px)",
                  fontWeight: 600,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.15,
                  color: "var(--ink-primary)",
                }}
              >
                {t("Hành trình một buổi tập thật", "One real training session, three steps")}
              </h2>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                {t(
                  "Chạm từng bước để xem quy trình từ đặt máy, soi khung xương 2D đến nhập nhật ký 1RM trực tiếp.",
                  "Click each step to walk through camera setup, 2D skeleton inspection, and live 1RM logging."
                )}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="tabular-nums text-xs font-medium" style={{ color: "var(--brand-pine)" }}>
                {t(`Bước ${activeStep + 1} / 3`, `Step ${activeStep + 1} / 3`)}
              </span>
              <button
                type="button"
                onClick={() => selectJourneyStep((activeStep + 1) % 3)}
                className="rounded-md border px-3 text-xs font-medium cursor-pointer"
                style={{
                  height: 32,
                  minHeight: 32,
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  color: "var(--ink-primary)",
                }}
              >
                {activeStep < 2
                  ? t("Bước tiếp theo →", "Next step →")
                  : t("Xem lại từ Bước 1", "Restart from Step 1")}
              </button>
            </div>
          </div>

          {/* Duolingo spring progress bar */}
          <div
            className="w-full h-1.5 rounded-full overflow-hidden mb-8"
            style={{ background: "var(--bg-subtle)" }}
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t("Tiến độ quy trình 3 bước", "3-step onboarding progress")}
          >
            <motion.div
              className="h-full rounded-full"
              style={{ background: "var(--brand-pine)" }}
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.34, ease: [0.34, 1.56, 0.64, 1] }
              }
            />
          </div>

          {/* Desktop Animated Signal Connector between Steps 1 -> 2 -> 3 */}
          <div className="hidden lg:block mb-4 px-16" aria-hidden="true">
            <svg viewBox="0 0 900 18" className="w-full h-4 overflow-visible">
              <line x1="20" y1="9" x2="880" y2="9" stroke="var(--border-hairline)" strokeWidth="1.25" />
              <line
                x1="20"
                y1="9"
                x2="880"
                y2="9"
                stroke="var(--brand-pine)"
                strokeWidth="2"
                strokeLinecap="round"
                className="gymai-wire-pulse"
              />
              <circle cx="20" cy="9" r="3.5" fill="var(--brand-pine)" />
              <circle cx="450" cy="9" r="3.5" fill="var(--brand-pine)" />
              <circle cx="880" cy="9" r="3.5" fill="var(--brand-pine)" />
            </svg>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Step 1: 10s Camera Setup (Flat 2D SVG) */}
            <article
              onClick={() => selectJourneyStep(0)}
              className="rounded-lg border p-5 flex flex-col gap-4 cursor-pointer"
              style={{
                background: "var(--bg-surface)",
                borderColor: activeStep === 0 ? "var(--brand-pine)" : "var(--border-hairline)",
                transition: "border-color var(--ease-ui)",
              }}
            >
              <div
                className="rounded-md border flex items-center justify-center p-4"
                style={{
                  height: 140,
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 240 110" className="w-full h-full">
                  <line x1="20" y1="92" x2="220" y2="92" stroke="var(--border-strong)" strokeWidth="1.5" />
                  <rect x="34" y="46" width="16" height="26" rx="3" fill="var(--ink-primary)" />
                  <line x1="42" y1="72" x2="34" y2="92" stroke="var(--ink-secondary)" strokeWidth="1.8" />
                  <line x1="42" y1="72" x2="50" y2="92" stroke="var(--ink-secondary)" strokeWidth="1.8" />
                  <polygon points="52,55 154,22 154,88" fill="var(--brand-pine-soft)" opacity="0.8" />
                  <circle cx="176" cy="30" r="8" fill="none" stroke="var(--brand-pine)" strokeWidth="2" />
                  <line x1="176" y1="38" x2="176" y2="66" stroke="var(--brand-pine)" strokeWidth="2" />
                  <line x1="176" y1="66" x2="164" y2="90" stroke="var(--brand-pine)" strokeWidth="2" />
                  <line x1="176" y1="66" x2="188" y2="90" stroke="var(--brand-pine)" strokeWidth="2" />
                  <line x1="162" y1="48" x2="190" y2="48" stroke="var(--ink-primary)" strokeWidth="2" />
                </svg>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-xs font-medium" style={{ color: "var(--brand-pine)" }}>
                  {t("Bước 1 · 10 giây", "Step 1 · 10 seconds")}
                </span>
                {completedSteps.includes(0) && (
                  <span
                    className="inline-flex items-center justify-center rounded-full text-xs font-semibold"
                    style={{
                      width: 20,
                      height: 20,
                      background: "var(--brand-pine-soft)",
                      color: "var(--brand-pine)",
                    }}
                    aria-label={t("Đã xem bước 1", "Step 1 completed")}
                  >
                    ✓
                  </span>
                )}
              </div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: "var(--ink-primary)" }}>
                {t("Đặt máy ngang hông, quay tại chỗ", "Place camera at hip height")}
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                {t(
                  "MediaPipe Pose chạy trực tiếp trên trình duyệt — 0 video gốc rời khỏi thiết bị của bạn.",
                  "MediaPipe Pose runs directly in your browser — zero raw videos leave your device."
                )}
              </p>
            </article>

            {/* Step 2: 2D Skeleton Lab Preview */}
            <article
              onClick={() => selectJourneyStep(1)}
              className="rounded-lg border p-5 flex flex-col gap-4 cursor-pointer"
              style={{
                background: "var(--bg-surface)",
                borderColor: activeStep === 1 ? "var(--brand-pine)" : "var(--border-hairline)",
                transition: "border-color var(--ease-ui)",
              }}
            >
              <div
                className="rounded-md border flex items-center justify-center p-4"
                style={{
                  height: 140,
                  background: "var(--lab-void)",
                  borderColor: "var(--lab-border)",
                }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 240 110" className="w-full h-full">
                  <line x1="88" y1="22" x2="106" y2="54" stroke="#B8F22C" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="106" y1="54" x2="140" y2="72" stroke="#B8F22C" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="140" y1="72" x2="122" y2="98" stroke="#B8F22C" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="88" cy="22" r="4" fill="#B8F22C" />
                  <circle cx="106" cy="54" r="4.5" fill="#B8F22C" />
                  <circle cx="140" cy="72" r="11" fill="rgba(0,153,255,0.18)" stroke="#0099FF" strokeWidth="1.5" />
                  <circle cx="140" cy="72" r="4.5" fill="#0099FF" />
                  <rect x="160" y="61" width="66" height="22" rx="5" fill="rgba(18,18,18,0.92)" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                  <text x="193" y="75" textAnchor="middle" fill="#F5F5F4" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
                    11° {t("Gối", "Knee")}
                  </text>
                </svg>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-xs font-medium" style={{ color: "var(--brand-pine)" }}>
                  {t("Bước 2 · Sau hiệp tập", "Step 2 · Between sets")}
                </span>
                {completedSteps.includes(1) && (
                  <span
                    className="inline-flex items-center justify-center rounded-full text-xs font-semibold"
                    style={{
                      width: 20,
                      height: 20,
                      background: "var(--brand-pine-soft)",
                      color: "var(--brand-pine)",
                    }}
                    aria-label={t("Đã xem bước 2", "Step 2 completed")}
                  >
                    ✓
                  </span>
                )}
              </div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: "var(--ink-primary)" }}>
                {t("Xem khung xương 2D & sửa đúng 1 lỗi chính", "Inspect 2D skeleton & fix 1 key fault")}
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                {t(
                  "Rule Engine tách riêng từng rep đạt và rep lỗi, kèm đúng một gợi ý rõ ràng cho hiệp kế tiếp.",
                  "The Rule Engine separates clean reps from faults and gives one focused cue for your next set."
                )}
              </p>
            </article>

            {/* Step 3: Notion Live Interactive Vietnamese Log & Inline Editable Chips */}
            <article
              onClick={() => selectJourneyStep(2)}
              className="rounded-lg border p-5 flex flex-col gap-4 cursor-pointer min-w-0"
              style={{
                background: "var(--bg-surface)",
                borderColor: activeStep === 2 ? "var(--brand-pine)" : "var(--border-hairline)",
                transition: "border-color var(--ease-ui)",
              }}
            >
              <div
                className="rounded-md border p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
                style={{
                  minHeight: 140,
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  value={demoLogText}
                  onChange={(e) => {
                    setDemoLogText(e.target.value);
                    selectJourneyStep(2);
                  }}
                  aria-label={t("Thử nhập câu nhật ký tập luyện", "Try typing a workout log sentence")}
                  className="w-full min-w-0 rounded-md border px-2.5 py-1.5 text-xs"
                  style={{
                    background: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                    color: "var(--ink-primary)",
                  }}
                />
                <InlineLogChips text={demoLogText} onChangeText={setDemoLogText} />
                <div className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                  {t(
                    "Bấm vào mức tạ hoặc số rep ở trên để sửa trực tiếp tại chỗ.",
                    "Click weight or reps above to edit inline and recalculate 1RM."
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-xs font-medium" style={{ color: "var(--brand-pine)" }}>
                  {t("Bước 3 · Thử nhập trực tiếp", "Step 3 · Try live inline log")}
                </span>
                {completedSteps.includes(2) && (
                  <span
                    className="inline-flex items-center justify-center rounded-full text-xs font-semibold"
                    style={{
                      width: 20,
                      height: 20,
                      background: "var(--brand-pine-soft)",
                      color: "var(--brand-pine)",
                    }}
                    aria-label={t("Đã xem bước 3", "Step 3 completed")}
                  >
                    ✓
                  </span>
                )}
              </div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: "var(--ink-primary)" }}>
                {t("Ghi nhật ký 1 câu & gửi PT duyệt", "Log in 1 sentence & sync with PT")}
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                {t(
                  "Tự tách thành thẻ dữ liệu nội tuyến, tính 1RM Epley tức thì và gửi khung xương 2D cho PT khi cần.",
                  "Parses into inline chips, computes Epley 1RM live, and routes 2D replays to your coach."
                )}
              </p>
            </article>
          </div>
        </section>

        {/* Beat 4B — Balanced 12-Column Editorial FAQ Accordion */}
        <section
          id="hoi-dap"
          className="w-full mx-auto px-6 py-16 md:py-20 border-t"
          style={{ maxWidth: 1280, borderColor: "var(--border-hairline)" }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-4 flex flex-col gap-4">
              <h2
                style={{
                  margin: 0,
                  fontSize: "clamp(26px, 3vw, 34px)",
                  fontWeight: 600,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.12,
                  color: "var(--ink-primary)",
                }}
              >
                {t("Câu hỏi thường gặp", "Frequently asked questions")}
              </h2>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-secondary)" }}>
                {t(
                  "Giải đáp nhanh về bảo mật video cục bộ, 3 bài tập Big-3 và quy trình huấn luyện viên duyệt kỹ thuật.",
                  "Quick answers on local video privacy, Big-3 scoring, and coach verification."
                )}
              </p>
              <div>
                <Link
                  to="/atlas"
                  className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium"
                  style={{
                    background: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                    color: "var(--ink-primary)",
                    transition: "border-color var(--ease-ui), background-color var(--ease-ui)",
                  }}
                >
                  {t("Khám phá 57 bài tập →", "Explore 57 exercises →")}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 border-t" style={{ borderColor: "var(--border-hairline)" }}>
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.q}
                    className="border-b transition-colors duration-150"
                    style={{
                      borderColor: "var(--border-hairline)",
                      background: isOpen ? "var(--bg-surface)" : "transparent",
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full py-4 px-3 flex items-center justify-between gap-4 text-left cursor-pointer"
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "var(--ink-primary)",
                        fontSize: 15,
                        fontWeight: 500,
                      }}
                    >
                      <span>{item.q}</span>
                      <motion.span
                        aria-hidden="true"
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
                        style={{
                          fontSize: 20,
                          lineHeight: 1,
                          color: isOpen ? "var(--brand-pine)" : "var(--ink-muted)",
                          display: "inline-block",
                          flexShrink: 0,
                        }}
                      >
                        +
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={reduced ? false : { height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={reduced ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          style={{ overflow: "hidden" }}
                        >
                          <p
                            style={{
                              margin: "0 0 16px",
                              padding: "0 12px",
                              fontSize: 14.5,
                              lineHeight: 1.6,
                              color: "var(--ink-secondary)",
                            }}
                          >
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Beat 4C — Commercial Multi-Column Footer with FAB Clearance */}
      <footer
        className="w-full border-t"
        style={{
          borderColor: "var(--border-hairline)",
          background: "var(--bg-surface)",
        }}
      >
        <div
          className="mx-auto px-6 pt-12 pb-24 md:pb-10 md:pr-24"
          style={{ maxWidth: 1280 }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b" style={{ borderColor: "var(--border-hairline)" }}>
            <div className="lg:col-span-4 flex flex-col gap-3">
              <LogoWordmark size="sm" />
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-secondary)", maxWidth: 320 }}>
                {t(
                  "Nền tảng phân tích kỹ thuật tập gym bằng MediaPipe cục bộ, nhật ký 1RM Epley và xác nhận trực tiếp từ huấn luyện viên.",
                  "Browser-native MediaPipe biomechanics, Epley 1RM tracking, and direct coach verification."
                )}
              </p>
              <span
                className="inline-flex items-center self-start rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  background: "var(--brand-pine-soft)",
                  color: "var(--brand-pine)",
                }}
              >
                {t("BR-02 · 0 video gốc tải lên máy chủ", "BR-02 · Zero raw video uploaded")}
              </span>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2.5 text-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--ink-muted)" }}>
                {t("Sản phẩm", "Product")}
              </span>
              <a href="#lab" style={{ color: "var(--ink-secondary)" }}>
                {t("Phòng Lab 3D", "3D Biomechanics Lab")}
              </a>
              <Link to="/atlas" style={{ color: "var(--ink-secondary)" }}>
                {t("Thư viện 57 bài tập", "57-Exercise Atlas")}
              </Link>
              <a href="#quy-trinh" style={{ color: "var(--ink-secondary)" }}>
                {t("Quy trình 3 bước", "3-Step Workflow")}
              </a>
              <a href="#hoi-dap" style={{ color: "var(--ink-secondary)" }}>
                {t("Câu hỏi thường gặp", "FAQ")}
              </a>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2.5 text-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--ink-muted)" }}>
                {t("Pháp lý & Tin cậy", "Legal & Trust")}
              </span>
              <Link to="/privacy" style={{ color: "var(--ink-secondary)" }}>
                {t("Chính sách quyền riêng tư", "Privacy Policy")}
              </Link>
              <Link to="/terms" style={{ color: "var(--ink-secondary)" }}>
                {t("Điều khoản & Miễn trừ y tế", "Terms & Medical Disclaimer")}
              </Link>
              <Link to="/privacy#br02" style={{ color: "var(--ink-secondary)" }}>
                {t("Cam kết xử lý cục bộ BR-02", "BR-02 Local Processing")}
              </Link>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2.5 text-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--ink-muted)" }}>
                {t("Tài khoản", "Account")}
              </span>
              <Link to="/login" style={{ color: "var(--ink-secondary)" }}>
                {t("Đăng nhập", "Sign in")}
              </Link>
              <Link to="/register" style={{ color: "var(--ink-secondary)" }}>
                {t("Tạo tài khoản", "Create account")}
              </Link>
              <a href="#tong-quan" style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
                {t("Lên đầu trang ↑", "Back to top ↑")}
              </a>
            </div>
          </div>

          <div
            className="pt-6 flex flex-wrap items-center justify-between gap-3 text-xs"
            style={{ color: "var(--ink-muted)" }}
          >
            <span>© 2026 GymAI Lab · {t("Hệ thống phân tích kỹ thuật sức mạnh", "Strength Biomechanics Platform")}</span>
            <span>support@gymai.vn</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
