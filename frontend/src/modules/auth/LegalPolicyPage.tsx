import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { LanguageToggle, useLocale } from "../../shared/i18n/LocaleContext";
import { BlurReveal, GlidePillTabs } from "../../shared/ui/MotionPrimitives";

export type LegalTab = "privacy" | "terms";

interface LegalSection {
  id?: string;
  heading: string;
  body: string;
  bullets?: string[];
}

export function LegalPolicyPage({ initialTab = "privacy" }: { initialTab?: LegalTab }) {
  const { t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();

  const resolvedTab: LegalTab =
    location.pathname === "/terms" ? "terms" : location.pathname === "/privacy" ? "privacy" : initialTab;

  const [tab, setTab] = useState<LegalTab>(resolvedTab);

  useEffect(() => {
    setTab(resolvedTab);
  }, [resolvedTab]);

  const handleTabChange = (next: LegalTab) => {
    setTab(next);
    navigate(next === "privacy" ? "/privacy" : "/terms", { replace: true });
  };

  const privacySections: LegalSection[] = [
    {
      id: "br02",
      heading: t("1. Nguyên tắc BR-02: Xử lý video 100% trên trình duyệt", "1. BR-02 Principle: 100% Browser-Native Video Processing"),
      body: t(
        "GymAI chạy mô hình MediaPipe Pose trực tiếp trên thiết bị của bạn (WebAssembly / WebGL). Ảnh và video tập luyện gốc không bao giờ được tải lên máy chủ, không lưu trữ đám mây và không gửi ra dịch vụ bên thứ ba.",
        "GymAI runs MediaPipe Pose directly inside your browser (WebAssembly / WebGL). Raw training photos and videos never leave your device, are never uploaded to our servers, and are never shared with third parties."
      ),
      bullets: [
        t("Chỉ trích xuất 33 tọa độ khớp 2D/3D ẩn danh và góc khớp theo từng nhịp.", "Only anonymized 33-joint 2D/3D coordinates and per-rep angles are extracted."),
        t("Không thu thập khuôn mặt, giọng nói thô hay dữ liệu sinh trắc học nhận dạng cá nhân.", "No raw facial imagery, raw voice audio, or biometric identity templates are stored."),
        t("Dữ liệu gửi về trợ lý AI luôn được ẩn danh PII trước khi suy luận.", "Context sent to the AI assistant is stripped of PII prior to inference."),
      ],
    },
    {
      heading: t("2. Dữ liệu tài khoản & nhật ký được lưu trữ", "2. Account & Training Data We Store"),
      body: t(
        "Để phục vụ theo dõi tiến độ 1RM và huấn luyện viên duyệt kỹ thuật, hệ thống chỉ lưu các thông tin thiết yếu do bạn chủ động tạo:",
        "To track 1RM progression and support coach technique reviews, GymAI stores only essential records you explicitly submit:"
      ),
      bullets: [
        t("Thông tin định danh tối thiểu: họ tên, email đăng nhập và vai trò tài khoản (Member / Trainer / Admin).", "Minimal account fields: full name, sign-in email, and role (Member / Trainer / Admin)."),
        t("Chỉ số tập luyện: bài tập, mức tạ, số hiệp/rep, 1RM Epley, điểm sẵn sàng và lịch sử đo cơ thể.", "Training metrics: exercise, load, sets/reps, Epley 1RM, readiness score, and body measurements."),
        t("Khung xương 2D/3D rút gọn và ghi chú kỹ thuật hai chiều giữa bạn và huấn luyện viên được phân công.", "Compact 2D/3D skeleton telemetry and two-way cues between you and your assigned coach."),
      ],
    },
    {
      heading: t("3. Kiểm soát truy cập, bảo mật & quyền của người dùng", "3. Access Control, Security & Your Rights"),
      body: t(
        "Mọi kết nối đều mã hóa qua HTTPS, phiên làm việc xác thực bằng JWT, và phân quyền chặt theo vai trò. Huấn luyện viên chỉ xem được dữ liệu của hội viên đã được phân công trực tiếp.",
        "All transport uses HTTPS with JWT-authenticated sessions and strict role-based access control. Trainers can only view records belonging to members explicitly assigned to them."
      ),
      bullets: [
        t("Bạn có quyền xem, xuất báo cáo tiến độ hoặc yêu cầu xóa lịch sử tập luyện và tài khoản bất kỳ lúc nào.", "You may inspect, export training summaries, or request deletion of your logs and account at any time."),
        t("Trình duyệt chỉ lưu token phiên, chế độ Sáng/Tối và ngôn ngữ VI/EN trong bộ nhớ cục bộ.", "Browser storage is limited to session tokens, Light/Dark preference, and VI/EN locale."),
      ],
    },
  ];

  const termsSections: LegalSection[] = [
    {
      heading: t("1. Phạm vi cung cấp dịch vụ GymAI", "1. Scope of the GymAI Platform"),
      body: t(
        "GymAI là nền tảng phân tích cơ sinh học và nhật ký tập luyện sức mạnh tập trung vào 3 bài tập nền tảng (Squat, Bench Press, Deadlift), theo dõi chỉ số cơ thể và phối hợp huấn luyện viên.",
        "GymAI is a biomechanical technique analysis and strength training log platform focused on the Big-3 lifts (Squat, Bench Press, Deadlift), body metrics, and coach review workflows."
      ),
    },
    {
      heading: t("2. Miễn trừ trách nhiệm y tế & an toàn tập luyện", "2. Sports & Medical Disclaimer"),
      body: t(
        "Các gợi ý góc khớp, cảnh báo quá tải (deload) và phản hồi từ Trợ lý GymAI chỉ mang tính hỗ trợ kỹ thuật tập luyện, không thay thế chẩn đoán y khoa, vật lý trị liệu hay tư vấn bác sĩ.",
        "Joint angle cues, deload alerts, and GymAI Assistant feedback are biomechanical training aids only. They do not constitute medical advice, physical therapy, or clinical diagnosis."
      ),
      bullets: [
        t("Luôn khởi động kỹ, dùng thanh bảo hiểm (safety pins) khi tập nặng và dừng ngay nếu thấy đau nhói bất thường.", "Always warm up properly, use safety pins for heavy lifts, and stop immediately if you feel sharp pain."),
        t("Tham khảo ý kiến chuyên gia y tế trước khi tập cường độ cao nếu bạn có tiền sử chấn thương cột sống hoặc khớp.", "Consult a qualified physician before high-intensity lifting if you have prior spine or joint injuries."),
      ],
    },
    {
      heading: t("3. Trách nhiệm tài khoản & quy tắc sử dụng", "3. Account Responsibilities & Acceptable Use"),
      body: t(
        "Tài khoản tự đăng ký mặc định ở vai trò Hội viên (Member). Tài khoản Huấn luyện viên (Trainer) và Quản trị viên (Admin) được cấp phát nội bộ để đảm bảo chất lượng chuyên môn.",
        "Self-registered accounts are provisioned as Member accounts. Trainer and Admin accounts are provisioned internally to preserve coaching integrity."
      ),
      bullets: [
        t("Không chia sẻ thông tin đăng nhập, không tự ý thu thập dữ liệu hoặc vượt quyền truy cập API của hệ thống.", "Do not share credentials, scrape endpoints, or attempt unauthorized API access."),
        t("Nội dung cập nhật chính sách có hiệu lực ngay khi công bố công khai trên trang này.", "Policy updates take effect upon publication on this page."),
      ],
    },
  ];

  const activeSections = tab === "privacy" ? privacySections : termsSections;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "var(--bg-canvas)",
        color: "var(--ink-primary)",
        fontFamily: "var(--font-sans)",
      }}
    >
      {/* Top Bar */}
      <header
        className="sticky top-0 z-40 w-full border-b backdrop-blur-md"
        style={{
          background: "color-mix(in srgb, var(--bg-canvas) 90%, transparent)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div
          className="mx-auto px-4 sm:px-6 flex items-center justify-between gap-4"
          style={{ maxWidth: 1120, height: 56 }}
        >
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="GymAI">
              <LogoWordmark size="md" />
            </Link>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center text-xs font-medium"
              style={{ color: "var(--ink-secondary)" }}
            >
              ← {t("Về trang chủ", "Back to home")}
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <LanguageToggle />
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center justify-center rounded-lg border px-3 text-xs font-medium"
              style={{
                height: 34,
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--ink-primary)",
              }}
            >
              {t("Đăng nhập", "Sign in")}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full mx-auto px-4 sm:px-6 py-10 md:py-14" style={{ maxWidth: 960 }}>
        <div className="flex flex-col gap-5 pb-8 border-b" style={{ borderColor: "var(--border-hairline)" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                background: "var(--brand-pine-soft)",
                color: "var(--brand-pine)",
              }}
            >
              {t("TÀI LIỆU PHÁP LÝ & TIN CẬY", "LEGAL & TRUST DOCUMENTATION")}
            </span>
            <span className="tabular-nums text-xs" style={{ color: "var(--ink-muted)" }}>
              {t("Cập nhật: 04/2026 · Hiệu lực toàn hệ thống", "Updated: 04/2026 · System-wide")}
            </span>
          </div>

          <BlurReveal
            as="h1"
            text={
              tab === "privacy"
                ? t("Chính sách Quyền riêng tư & Bảo mật BR-02", "Privacy Policy & BR-02 Local Security")
                : t("Điều khoản Sử dụng & Miễn trừ Y tế", "Terms of Service & Medical Disclaimer")
            }
            style={{
              margin: 0,
              fontSize: "clamp(26px, 3.4vw, 38px)",
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.12,
              color: "var(--ink-primary)",
            }}
          />

          <div>
            <GlidePillTabs
              ariaLabel={t("Chọn tài liệu pháp lý", "Select legal document")}
              darkSurface={false}
              active={tab}
              onChange={handleTabChange}
              options={[
                { id: "privacy", label: t("Quyền riêng tư (BR-02)", "Privacy Policy (BR-02)") },
                { id: "terms", label: t("Điều khoản & Miễn trừ", "Terms & Disclaimer") },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-6 pt-8">
          {activeSections.map((sec) => (
            <section
              key={sec.heading}
              id={sec.id}
              className="rounded-xl border p-6"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <h2
                style={{
                  margin: "0 0 10px",
                  fontSize: 18,
                  fontWeight: 600,
                  lineHeight: 1.3,
                  color: "var(--ink-primary)",
                }}
              >
                {sec.heading}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 14.5,
                  lineHeight: 1.65,
                  color: "var(--ink-secondary)",
                }}
              >
                {sec.body}
              </p>
              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="mt-3 flex flex-col gap-2 pl-5 list-disc text-sm" style={{ color: "var(--ink-secondary)" }}>
                  {sec.bullets.map((b) => (
                    <li key={b} style={{ lineHeight: 1.55 }}>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>

      <footer
        className="w-full border-t"
        style={{
          borderColor: "var(--border-hairline)",
          background: "var(--bg-surface)",
        }}
      >
        <div
          className="mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs"
          style={{ maxWidth: 960, color: "var(--ink-muted)" }}
        >
          <span>© 2026 GymAI Lab · support@gymai.vn</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" style={{ color: "var(--ink-secondary)" }}>
              {t("Trang chủ", "Home")}
            </Link>
            <Link to="/atlas" style={{ color: "var(--ink-secondary)" }}>
              {t("Thư viện bài tập", "Exercise Library")}
            </Link>
            <Link to="/register" style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
              {t("Tạo tài khoản →", "Create account →")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
