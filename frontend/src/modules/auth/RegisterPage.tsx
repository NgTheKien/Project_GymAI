import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { LanguageToggle, useLocale } from "../../shared/i18n/LocaleContext";
import { BlurReveal, CircularStampBadge, SegmentedMeter } from "../../shared/ui/MotionPrimitives";
import { authApi } from "./authApi";
import {
  evaluatePasswordStrength,
  validateEmail,
  validatePasswordBr11,
} from "./passwordValidation";

export function RegisterPage() {
  const { t } = useLocale();
  const reduced = useReducedMotion();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [nameError, setNameError] = useState<string | undefined>();
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [errorCode, setErrorCode] = useState<MessageCode | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [duplicateEmail, setDuplicateEmail] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const strength = evaluatePasswordStrength(password);

  const validateFullName = (value: string): string | undefined => {
    if (!value.trim()) return t("Vui lòng nhập họ và tên.", "Please enter your full name.");
    if (value.trim().length < 2) return t("Họ và tên cần tối thiểu 2 ký tự.", "Full name must be at least 2 characters.");
    return undefined;
  };

  const validateConfirm = (value: string, original: string): string | undefined => {
    if (!value) return t("Vui lòng nhập lại mật khẩu.", "Please confirm your password.");
    if (value !== original) return t("Mật khẩu nhập lại chưa khớp.", "Passwords do not match.");
    return undefined;
  };

  const handlePasswordKeyEvent = (e: KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCode(undefined);
    setErrorMessage(undefined);
    setDuplicateEmail(false);

    const nextNameError = validateFullName(fullName);
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePasswordBr11(password);
    const nextConfirmError = validateConfirm(confirmPassword, password);

    setNameError(nextNameError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);

    if (nextNameError) {
      nameRef.current?.focus();
      return;
    }
    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
      return;
    }
    if (nextConfirmError) {
      confirmRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await authApi.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate("/onboarding", {
        replace: true,
        state: { registeredEmail: email.trim(), justRegistered: true },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setErrorCode("MSG-08");
          setDuplicateEmail(true);
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage(t("Không thể đăng ký lúc này. Vui lòng thử lại.", "Registration failed. Please try again."));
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
            {t("Bảo mật video gốc ngay trên thiết bị", "Raw video stays private on your device")}
          </div>
          <BlurReveal
            as="h2"
            text={t("Xây dựng nền tảng sức mạnh an toàn & bền vững.", "Build a strength foundation safely & sustainably.")}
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
              "Tạo tài khoản hội viên để bắt đầu kiểm tra tư thế, phân tích Squat, Bench Press, Deadlift và lưu tiến độ tập luyện mỗi tuần.",
              "Create a member account to check posture, analyze Squat, Bench Press, and Deadlift, and track weekly strength progress."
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
            {t("Tạo tài khoản mới", "Create a new account")}
          </h1>
          <p style={{ margin: "0 0 18px", fontSize: 14, color: "var(--text-secondary)" }}>
            {t(
              "Đăng ký hội viên để bắt đầu phân tích kỹ thuật và lưu tiến độ tập luyện.",
              "Register as a member to start technique analysis and progress tracking."
            )}
          </p>

          <div className="gymai-auth-notice" style={{ marginBottom: 18 }}>
            {t(
              "Tài khoản tự đăng ký luôn là hội viên. Tài khoản PT và quản trị viên do hệ thống cấp.",
              "Self-registered accounts are always Member accounts. Trainer and Admin accounts are provisioned by the system."
            )}
          </div>

          {(errorCode || errorMessage) && (
            <div style={{ marginBottom: 18 }}>
              <Toast
                code={errorCode}
                message={errorMessage}
                variant="error"
                onClose={() => {
                  setErrorCode(undefined);
                  setErrorMessage(undefined);
                  setDuplicateEmail(false);
                }}
              />
              {duplicateEmail && (
                <p style={{ margin: "8px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
                  {t("Bạn đã có tài khoản với email này?", "Already have an account with this email?")}{" "}
                  <Link
                    to="/login"
                    state={{ registeredEmail: email.trim() }}
                    style={{ color: "var(--brand-orange-light)", fontWeight: 600 }}
                  >
                    {t("Đăng nhập ngay", "Sign in now")}
                  </Link>
                </p>
              )}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            <div className="gymai-field">
              <label className="gymai-label" htmlFor="register-name">
                {t("Họ và tên", "Full name")}
              </label>
              <input
                ref={nameRef}
                id="register-name"
                type="text"
                className={`gymai-input ${nameError ? "gymai-input--invalid" : ""}`}
                placeholder={t("Nguyễn Văn An", "Alex Nguyen")}
                autoComplete="name"
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "register-name-error" : undefined}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (nameError) setNameError(validateFullName(e.target.value));
                }}
                onBlur={() => setNameError(validateFullName(fullName))}
                required
              />
              {nameError && (
                <p id="register-name-error" className="gymai-field-error" role="alert">
                  {nameError}
                </p>
              )}
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="register-email">
                Email
              </label>
              <input
                ref={emailRef}
                id="register-email"
                type="email"
                className={`gymai-input ${emailError ? "gymai-input--invalid" : ""}`}
                placeholder="ban@example.com"
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "register-email-error" : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(validateEmail(e.target.value));
                }}
                onBlur={() => setEmailError(validateEmail(email))}
                required
              />
              {emailError && (
                <p id="register-email-error" className="gymai-field-error" role="alert">
                  {emailError}
                </p>
              )}
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="register-password">
                {t("Mật khẩu", "Password")}
              </label>
              <div className="gymai-input-wrap">
                <input
                  ref={passwordRef}
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  className={`gymai-input ${passwordError ? "gymai-input--invalid" : ""}`}
                  placeholder={t("Tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số", "At least 8 characters with uppercase, lowercase, and a number")}
                  autoComplete="new-password"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "register-password-error" : "register-password-hint"}
                  value={password}
                  onChange={(e) => {
                    const next = e.target.value;
                    setPassword(next);
                    if (passwordError) setPasswordError(validatePasswordBr11(next));
                    if (confirmError && confirmPassword) {
                      setConfirmError(validateConfirm(confirmPassword, next));
                    }
                  }}
                  onBlur={() => setPasswordError(validatePasswordBr11(password))}
                  onKeyUp={handlePasswordKeyEvent}
                  onKeyDown={handlePasswordKeyEvent}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="gymai-input-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}
                >
                  {showPassword ? t("Ẩn", "Hide") : t("Hiện", "Show")}
                </button>
              </div>

              {strength && (
                <div style={{ marginTop: 6 }} aria-live="polite">
                  <SegmentedMeter
                    label={t("Độ mạnh mật khẩu", "Password strength")}
                    valueText={strength.label}
                    percent={strength.score === 1 ? 22 : strength.score === 2 ? 56 : 90}
                    zones={[
                      { label: t("Yếu", "Weak"), tone: "fault", widthPct: 34 },
                      { label: t("Khá", "Fair"), tone: "warn", widthPct: 33 },
                      { label: t("Mạnh", "Strong"), tone: "ok", widthPct: 33 },
                    ]}
                  />
                </div>
              )}

              {capsLockOn && (
                <p className="gymai-field-warn" role="status">
                  {t("Caps Lock đang bật.", "Caps Lock is on.")}
                </p>
              )}

              {passwordError ? (
                <p id="register-password-error" className="gymai-field-error" role="alert">
                  {passwordError}
                </p>
              ) : (
                <p id="register-password-hint" className="gymai-field-hint">
                  {t("Tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường và chữ số.", "At least 8 characters, including uppercase, lowercase, and a number.")}
                </p>
              )}
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="register-confirm-password">
                {t("Nhập lại mật khẩu", "Confirm password")}
              </label>
              <div className="gymai-input-wrap">
                <input
                  ref={confirmRef}
                  id="register-confirm-password"
                  type={showConfirm ? "text" : "password"}
                  className={`gymai-input ${confirmError ? "gymai-input--invalid" : ""}`}
                  placeholder={t("Nhập lại mật khẩu vừa tạo", "Re-enter your password")}
                  autoComplete="new-password"
                  aria-invalid={Boolean(confirmError)}
                  aria-describedby={confirmError ? "register-confirm-error" : undefined}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (confirmError) setConfirmError(validateConfirm(e.target.value, password));
                  }}
                  onBlur={() => setConfirmError(validateConfirm(confirmPassword, password))}
                  required
                />
                <button
                  type="button"
                  className="gymai-input-toggle"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? t("Ẩn mật khẩu nhập lại", "Hide confirm password") : t("Hiện mật khẩu nhập lại", "Show confirm password")}
                >
                  {showConfirm ? t("Ẩn", "Hide") : t("Hiện", "Show")}
                </button>
              </div>
              {confirmError ? (
                <p id="register-confirm-error" className="gymai-field-error" role="alert">
                  {confirmError}
                </p>
              ) : (
                confirmPassword.length > 0 &&
                confirmPassword === password && (
                  <p className="text-xs font-medium" style={{ margin: "4px 0 0", color: "var(--status-ok)" }} role="status">
                    ✓ {t("Khớp mật khẩu", "Passwords match")}
                  </p>
                )
              )}
            </div>

            <div style={{ marginTop: 6 }}>
              <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
                {t("Đăng ký hội viên", "Create Member Account")}
              </Button>
            </div>

            <p
              style={{
                margin: "12px 0 0",
                fontSize: 12,
                lineHeight: 1.55,
                textAlign: "center",
                color: "var(--ink-muted)",
              }}
            >
              {t("Bằng việc tạo tài khoản, bạn đồng ý với ", "By creating an account, you agree to our ")}
              <Link to="/terms" style={{ color: "var(--ink-primary)", textDecoration: "underline" }}>
                {t("Điều khoản sử dụng", "Terms of Service")}
              </Link>
              {t(" và ", " and ")}
              <Link to="/privacy" style={{ color: "var(--ink-primary)", textDecoration: "underline" }}>
                {t("Chính sách quyền riêng tư (BR-02)", "Privacy Policy (BR-02)")}
              </Link>
              .
            </p>
          </form>

          <p
            style={{
              margin: "22px 0 0",
              textAlign: "center",
              fontSize: 14,
              color: "var(--text-secondary)",
            }}
          >
            {t("Đã có tài khoản?", "Already have an account?")}{" "}
            <Link to="/login" style={{ color: "var(--brand-pine)", fontWeight: 600 }}>
              {t("Đăng nhập", "Sign in")}
            </Link>
          </p>
        </motion.section>
      </main>
    </div>
  );
}
