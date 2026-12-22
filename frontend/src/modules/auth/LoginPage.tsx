import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { LanguageToggle, useLocale } from "../../shared/i18n/LocaleContext";
import { BlurReveal, CircularStampBadge } from "../../shared/ui/MotionPrimitives";
import { useAuth } from "./AuthContext";
import { validateEmail } from "./passwordValidation";
import { getHomeRouteForRole } from "./roleRoutes";

interface LoginLocationState {
  from?: { pathname?: string };
  registeredEmail?: string;
}

const DEMO_ACCOUNTS = [
  { role: "Hội viên", badge: "MEMBER", email: "khang@gymai.vn", password: "Password123" },
  { role: "Huấn luyện viên", badge: "TRAINER", email: "pt.quan@gymai.vn", password: "Password123" },
  { role: "Quản trị", badge: "ADMIN", email: "admin@gymai.vn", password: "Password123" },
] as const;

export function LoginPage() {
  const { t } = useLocale();
  const reduced = useReducedMotion();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LoginLocationState | null) ?? null;

  const [email, setEmail] = useState(state?.registeredEmail ?? "");
  const [password, setPassword] = useState("");
  const [filledDemoEmail, setFilledDemoEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [errorCode, setErrorCode] = useState<MessageCode | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [registeredNotice, setRegisteredNotice] = useState<string | undefined>(
    state?.registeredEmail
      ? t("Đăng ký thành công. Vui lòng nhập mật khẩu để đăng nhập.", "Registration succeeded. Please enter your password to sign in.")
      : new URLSearchParams(location.search).get("expired") === "1"
        ? t("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", "Your session has expired. Please sign in again.")
        : undefined
  );

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handlePasswordKeyEvent = (e: KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCode(undefined);
    setErrorMessage(undefined);

    const nextEmailError = validateEmail(email);
    const nextPasswordError = password ? undefined : t("Vui lòng nhập mật khẩu.", "Please enter your password.");
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const requestedPath = state?.from?.pathname;
      const canUseRequested =
        requestedPath &&
        requestedPath !== "/login" &&
        requestedPath !== "/register" &&
        requestedPath !== "/";
      navigate(canUseRequested ? requestedPath : getHomeRouteForRole(user.role), {
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setErrorCode("MSG-04");
        } else if (err.status === 401) {
          setErrorCode("MSG-09");
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorCode("MSG-09");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="gymai-auth-split">
      {/* Left Athletic Visual Panel — Carbon & Volt Studio */}
      <aside className="gymai-auth-visual" aria-label={t("Hình ảnh phòng tập GymAI", "GymAI strength studio")}>
        <img
          src="/images/hero-studio-warm.webp"
          alt={t("Phòng tập GymAI ánh sáng tự nhiên tối giản", "Minimalist natural-light GymAI strength studio")}
          decoding="async"
          className="gymai-auth-visual__img"
        />
        <div
          className="gymai-auth-visual__scrim"
          style={{
            background:
              "linear-gradient(180deg, rgba(10,10,10,0.48) 0%, rgba(10,10,10,0.14) 42%, rgba(10,10,10,0.88) 100%)",
          }}
          aria-hidden="true"
        />

        <div className="gymai-auth-visual__content flex items-start justify-between gap-4">
          <Link to="/">
            <LogoWordmark size="lg" />
          </Link>
          <CircularStampBadge
            size={74}
            tone="volt"
            text={t(
              "33 KHỚP • KHÔNG TẢI VIDEO • GYMAI LAB • ",
              "33 JOINTS • ZERO RAW UPLOAD • GYMAI LAB • "
            )}
          />
        </div>

        <div
          className="gymai-auth-visual__content rounded-2xl border p-6 backdrop-blur-md"
          style={{
            maxWidth: 480,
            background: "rgba(18, 18, 18, 0.78)",
            borderColor: "rgba(255, 255, 255, 0.14)",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "5px 12px",
              borderRadius: "var(--radius-pill)",
              background: "rgba(184, 242, 44, 0.16)",
              border: "1px solid rgba(184, 242, 44, 0.42)",
              color: "#B8F22C",
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {t("Phân tích 33 khớp trực tiếp trên trình duyệt", "Browser-native 33-joint pose analysis")}
          </div>
          <BlurReveal
            as="h2"
            text={t("Mỗi rep chuẩn xác, mỗi buổi tập tiến bộ.", "Every rep with precision, every session progressing.")}
            style={{
              margin: "0 0 10px",
              fontSize: "clamp(26px, 2.4vw, 32px)",
              lineHeight: 1.15,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: "#F5F5F4",
            }}
          />
          <p style={{ margin: "0 0 16px", fontSize: 14.5, lineHeight: 1.6, color: "#D4D4D8" }}>
            {t(
              "Đăng nhập để tiếp tục theo dõi nhật ký tập luyện, chỉ số 1RM và nhận góp ý trực tiếp từ huấn luyện viên phụ trách.",
              "Sign in to track your workout journal, Epley 1RM metrics, and direct technique feedback from your coach."
            )}
          </p>
          <svg viewBox="0 0 360 8" className="w-full h-2 mb-3" aria-hidden="true">
            <line x1="0" y1="4" x2="360" y2="4" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
            <line x1="0" y1="4" x2="360" y2="4" stroke="#B8F22C" strokeWidth="1.8" strokeLinecap="round" className="gymai-wire-pulse" />
          </svg>
          <div className="flex flex-wrap gap-2 text-xs font-medium" style={{ color: "#E4E4E7" }}>
            <span className="rounded-md px-2.5 py-1 border" style={{ borderColor: "rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.05)" }}>
              {t("33 khớp 3D/2D", "33-joint 3D/2D")}
            </span>
            <span className="rounded-md px-2.5 py-1 border" style={{ borderColor: "rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.05)" }}>
              {t("0 video lên server", "Zero raw upload")}
            </span>
            <span className="rounded-md px-2.5 py-1 border" style={{ borderColor: "rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.05)" }}>
              1RM Epley &amp; PT
            </span>
          </div>
        </div>
      </aside>

      {/* Right Obsidian Auth Panel */}
      <main className="gymai-auth-panel">
        <div className="gymai-auth-corner">
          <ThemeToggle />
          <LanguageToggle />
        </div>

        <div className="gymai-auth-panel__logo" style={{ marginBottom: 24 }}>
          <Link to="/">
            <LogoWordmark size="lg" />
          </Link>
        </div>

        <motion.section
          className="gymai-card gymai-auth-card"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link to="/" className="gymai-auth-back">
            ← {t("Trang chủ", "Home")}
          </Link>

          <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 600 }}>
            {t("Đăng nhập tài khoản", "Sign in to GymAI")}
          </h1>
          <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--text-secondary)" }}>
            {t(
              "Chào mừng bạn quay lại hành trình tập luyện chuẩn kỹ thuật.",
              "Welcome back to structured, form-first strength training."
            )}
          </p>

          {registeredNotice && (
            <div style={{ marginBottom: 18 }}>
              <Toast
                message={registeredNotice}
                variant="success"
                onClose={() => setRegisteredNotice(undefined)}
              />
            </div>
          )}

          {(errorCode || errorMessage) && (
            <div style={{ marginBottom: 18 }}>
              <Toast
                code={errorCode}
                message={errorMessage}
                variant="error"
                onClose={() => {
                  setErrorCode(undefined);
                  setErrorMessage(undefined);
                }}
              />
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            <div className="gymai-field">
              <label className="gymai-label" htmlFor="login-email">
                Email
              </label>
              <input
                ref={emailRef}
                id="login-email"
                type="email"
                className={`gymai-input ${emailError ? "gymai-input--invalid" : ""}`}
                placeholder={t("ban@example.com", "you@example.com")}
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "login-email-error" : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(validateEmail(e.target.value));
                }}
                onBlur={() => setEmailError(validateEmail(email))}
                required
              />
              {emailError && (
                <p id="login-email-error" className="gymai-field-error" role="alert">
                  {emailError}
                </p>
              )}
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="login-password">
                {t("Mật khẩu", "Password")}
              </label>
              <div className="gymai-input-wrap">
                <input
                  ref={passwordRef}
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className={`gymai-input ${passwordError ? "gymai-input--invalid" : ""}`}
                  placeholder={t("Nhập mật khẩu", "Enter password")}
                  autoComplete="current-password"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "login-password-error" : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError && e.target.value) setPasswordError(undefined);
                  }}
                  onKeyUp={handlePasswordKeyEvent}
                  onKeyDown={handlePasswordKeyEvent}
                  required
                />
                <button
                  type="button"
                  className="gymai-input-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? t("Ẩn mật khẩu", "Hide password")
                      : t("Hiện mật khẩu", "Show password")
                  }
                >
                  {showPassword ? t("Ẩn", "Hide") : t("Hiện", "Show")}
                </button>
              </div>
              {capsLockOn && (
                <p className="gymai-field-warn" role="status">
                  {t("Caps Lock đang bật.", "Caps Lock is on.")}
                </p>
              )}
              {passwordError && (
                <p id="login-password-error" className="gymai-field-error" role="alert">
                  {passwordError}
                </p>
              )}
            </div>

            <div style={{ marginTop: 6 }}>
              <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
                {t("Đăng nhập", "Sign in")}
              </Button>
            </div>
          </form>

          <div className="gf-demo-panel" aria-label={t("Tài khoản mẫu dùng thử", "Quick demo accounts")}>
            <div className="gf-demo-panel__head">
              <span className="gf-demo-panel__title">{t("Tài khoản mẫu kiểm thử nhanh", "Quick Demo Accounts")}</span>
              <span className="gf-demo-panel__hint">{t("Bấm để điền sẵn email & mật khẩu", "Click to autofill email & password")}</span>
            </div>
            <div className="gf-demo-grid">
              {DEMO_ACCOUNTS.map((acc) => {
                const isSelected = email.trim().toLowerCase() === acc.email;
                const justFilled = filledDemoEmail === acc.email && isSelected;
                const roleLabel =
                  acc.badge === "MEMBER"
                    ? t("Hội viên", "Member")
                    : acc.badge === "TRAINER"
                      ? t("Huấn luyện viên", "Trainer")
                      : t("Quản trị", "Admin");
                return (
                  <motion.button
                    key={acc.email}
                    type="button"
                    whileHover={reduced ? undefined : { y: -2 }}
                    whileTap={reduced ? undefined : { scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 460, damping: 32 }}
                    className={`gf-demo-card relative ${isSelected ? "is-selected" : ""}`}
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setFilledDemoEmail(acc.email);
                      setEmailError(undefined);
                      setPasswordError(undefined);
                      setErrorCode(undefined);
                      setErrorMessage(undefined);
                    }}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span className="gf-demo-card__role">{roleLabel}</span>
                      {justFilled && (
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: "var(--brand-pine)" }}
                        >
                          ✓ {t("Đã điền", "Filled")}
                        </span>
                      )}
                    </div>
                    <span className="gf-demo-card__email">{acc.email}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <p
            style={{
              margin: "22px 0 0",
              textAlign: "center",
              fontSize: 14,
              color: "var(--text-secondary)",
            }}
          >
            {t("Chưa có tài khoản?", "Don't have an account?")}{" "}
            <Link to="/register" style={{ color: "var(--brand-pine)", fontWeight: 600 }}>
              {t("Đăng ký ngay", "Sign up now")}
            </Link>
          </p>

          <div
            className="mt-4 pt-3 border-t flex flex-wrap items-center justify-center gap-3 text-xs"
            style={{ borderColor: "var(--border-hairline)", color: "var(--ink-muted)" }}
          >
            <Link to="/privacy" style={{ color: "var(--ink-secondary)" }}>
              {t("Chính sách quyền riêng tư", "Privacy Policy")}
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms" style={{ color: "var(--ink-secondary)" }}>
              {t("Điều khoản sử dụng", "Terms of Service")}
            </Link>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
