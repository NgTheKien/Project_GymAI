import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { LanguageToggle, useLocale } from "../../shared/i18n/LocaleContext";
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
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LoginLocationState | null) ?? null;

  const [email, setEmail] = useState(state?.registeredEmail ?? "");
  const [password, setPassword] = useState("");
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
      {/* Left Athletic Visual Panel */}
      <aside className="gymai-auth-visual" aria-label="Hình ảnh minh họa GymAI">
        <img
          src="/images/hero-focus.jpg"
          alt="Vận động viên dưới ánh sáng studio GymAI"
          className="gymai-auth-visual__img"
        />
        <div className="gymai-auth-visual__scrim" aria-hidden="true" />

        <div className="gymai-auth-visual__content">
          <Link to="/">
            <LogoWordmark size="lg" />
          </Link>
        </div>

        <div className="gymai-auth-visual__content" style={{ maxWidth: 460 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "5px 12px",
              borderRadius: "var(--radius-pill)",
              background: "rgba(255, 90, 31, 0.16)",
              border: "1px solid var(--border-accent)",
              color: "var(--brand-orange-light)",
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {t("Phân tích 33 khớp trực tiếp trên trình duyệt", "Browser-native 33-joint pose analysis")}
          </div>
          <h2
            style={{
              margin: "0 0 12px",
              fontSize: 32,
              lineHeight: 1.15,
              fontWeight: 600,
              letterSpacing: "-0.03em",
            }}
          >
            {t("Mỗi rep chuẩn xác,", "Every rep with precision,")}{" "}
            <span style={{ color: "var(--brand-orange)" }}>
              {t("mỗi buổi tập tiến bộ.", "every session progressing.")}
            </span>
          </h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "var(--text-secondary)" }}>
            {t(
              "Đăng nhập để tiếp tục theo dõi nhật ký tập luyện, chỉ số 1RM và nhận góp ý trực tiếp từ huấn luyện viên phụ trách.",
              "Sign in to track your workout journal, Epley 1RM metrics, and direct technique feedback from your coach."
            )}
          </p>
        </div>
      </aside>

      {/* Right Obsidian Auth Panel */}
      <main className="gymai-auth-panel">
        <div className="gymai-auth-corner">
          <LanguageToggle />
          <ThemeToggle />
        </div>

        <div className="gymai-auth-panel__logo" style={{ marginBottom: 24 }}>
          <Link to="/">
            <LogoWordmark size="lg" />
          </Link>
        </div>

        <section className="gymai-card gymai-auth-card">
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
                const roleLabel =
                  acc.badge === "MEMBER"
                    ? t("Hội viên", "Member")
                    : acc.badge === "TRAINER"
                      ? t("Huấn luyện viên", "Trainer")
                      : t("Quản trị", "Admin");
                return (
                  <button
                    key={acc.email}
                    type="button"
                    className={`gf-demo-card ${isSelected ? "is-selected" : ""}`}
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setEmailError(undefined);
                      setPasswordError(undefined);
                      setErrorCode(undefined);
                      setErrorMessage(undefined);
                    }}
                  >
                    <span className="gf-demo-card__role">{roleLabel}</span>
                    <span className="gf-demo-card__email">{acc.email}</span>
                  </button>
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
            <Link to="/register" style={{ color: "var(--brand-orange-light)", fontWeight: 600 }}>
              {t("Đăng ký ngay", "Sign up now")}
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
