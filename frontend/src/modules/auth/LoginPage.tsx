import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { useAuth } from "./AuthContext";
import { validateEmail } from "./passwordValidation";
import { getHomeRouteForRole } from "./roleRoutes";

interface LoginLocationState {
  from?: { pathname?: string };
  registeredEmail?: string;
}

const DEMO_QUICK_LOGIN_ENABLED = import.meta.env.VITE_DEMO_QUICK_LOGIN === "true";
const DEMO_EMAILS = [
  { role: "Hội viên", email: "khang@gymai.vn" },
  { role: "PT", email: "pt.quan@gymai.vn" },
  { role: "Quản trị", email: "admin@gymai.vn" },
] as const;

export function LoginPage() {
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
      ? "Đăng ký thành công. Vui lòng nhập mật khẩu để đăng nhập."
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
    const nextPasswordError = password ? undefined : "Vui lòng nhập mật khẩu.";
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
      {/* Left Editorial Visual Panel */}
      <aside className="gymai-auth-visual" aria-label="Hình ảnh minh họa Squat">
        <img
          src="/images/hero-burgundy.png"
          alt="Vận động viên tập Squat trong studio ánh sáng burgundy"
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
              background: "rgba(255, 240, 220, 0.12)",
              border: "1px solid rgba(255, 240, 220, 0.28)",
              color: "#fff0dc",
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            Phân tích 33 khớp trực tiếp trên trình duyệt
          </div>
          <h2
            style={{
              margin: "0 0 12px",
              fontSize: 32,
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              color: "#fff0dc",
            }}
          >
            Tập đúng từng nhịp,{" "}
            <span style={{ color: "#f2c094" }}>tiến bộ an toàn mỗi tuần.</span>
          </h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "rgba(255, 240, 220, 0.8)" }}>
            Đăng nhập để tiếp tục phân tích Squat, Bench Press, Deadlift và nhận duyệt kết quả trực
            tiếp từ huấn luyện viên phụ trách.
          </p>
        </div>
      </aside>

      {/* Right Editorial Auth Panel */}
      <main className="gymai-auth-panel">
        <div className="gymai-auth-corner">
          <ThemeToggle />
        </div>

        <div style={{ marginBottom: 20 }}>
          <Link to="/">
            <LogoWordmark size="lg" />
          </Link>
        </div>

        <section className="gymai-card gymai-auth-card">
          <Link to="/" className="gymai-auth-back">
            ← Trang chủ
          </Link>

          <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
            Đăng nhập tài khoản
          </h1>
          <p style={{ margin: "0 0 22px", fontSize: 14, color: "var(--text-secondary)" }}>
            Chào mừng bạn quay lại hành trình tập luyện chuẩn kỹ thuật.
          </p>

          {registeredNotice && (
            <div style={{ marginBottom: 16 }}>
              <Toast
                message={registeredNotice}
                variant="success"
                onClose={() => setRegisteredNotice(undefined)}
              />
            </div>
          )}

          {(errorCode || errorMessage) && (
            <div style={{ marginBottom: 16 }}>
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
                placeholder="ban@example.com"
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
                Mật khẩu
              </label>
              <div className="gymai-input-wrap">
                <input
                  ref={passwordRef}
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className={`gymai-input ${passwordError ? "gymai-input--invalid" : ""}`}
                  placeholder="Nhập mật khẩu"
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
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? "Ẩn" : "Hiện"}
                </button>
              </div>
              {capsLockOn && (
                <p className="gymai-field-warn" role="status">
                  Caps Lock đang bật.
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
                Đăng nhập
              </Button>
            </div>
          </form>

          {DEMO_QUICK_LOGIN_ENABLED && (
            <div className="gymai-demo-box">
              <p className="gymai-demo-box__title">
                Điền nhanh email môi trường thử nghiệm (nhập mật khẩu từ cấu hình nội bộ)
              </p>
              <div className="gymai-demo-grid">
                {DEMO_EMAILS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    className="gymai-demo-btn"
                    onClick={() => {
                      setEmail(acc.email);
                      setEmailError(undefined);
                      setErrorCode(undefined);
                      setErrorMessage(undefined);
                      passwordRef.current?.focus();
                    }}
                  >
                    <span className="gymai-demo-btn__role">{acc.role}</span>
                    <span className="gymai-demo-btn__email">{acc.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p
            style={{
              margin: "22px 0 0",
              textAlign: "center",
              fontSize: 14,
              color: "var(--text-secondary)",
            }}
          >
            Chưa có tài khoản?{" "}
            <Link to="/register" style={{ color: "var(--brand-orange-light)", fontWeight: 700 }}>
              Đăng ký ngay
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
