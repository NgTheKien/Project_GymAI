import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { useAuth } from "./AuthContext";

const DEMO_ACCOUNTS = [
  { role: "Hội viên", email: "khang@gymai.vn" },
  { role: "PT", email: "pt.quan@gymai.vn" },
  { role: "Quản trị", email: "admin@gymai.vn" },
] as const;

const DEMO_PASSWORD = "Password123";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorCode, setErrorCode] = useState<MessageCode | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCode(undefined);
    setErrorMessage(undefined);

    if (!email.trim() || !password) {
      setErrorCode("MSG-09");
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      if (user.role === "ADMIN") {
        navigate("/admin/users", { replace: true });
      } else {
        navigate("/member/profile", { replace: true });
      }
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
      <aside className="gymai-auth-visual" aria-label="Hình ảnh minh họa Squat">
        <img
          src="/images/hero-squat.png"
          alt="Vận động viên tập Squat với khung xương phân tích kỹ thuật GymAI"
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
            Phân tích 33 khớp trực tiếp trên trình duyệt
          </div>
          <h2
            style={{
              margin: "0 0 12px",
              fontSize: 32,
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: "-0.03em",
            }}
          >
            Mỗi rep chuẩn xác,{" "}
            <span style={{ color: "var(--brand-orange)" }}>mỗi buổi tập tiến bộ.</span>
          </h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "var(--text-secondary)" }}>
            Đăng nhập để tiếp tục theo dõi nhật ký tập luyện, chỉ số 1RM và nhận góp ý trực
            tiếp từ huấn luyện viên phụ trách.
          </p>
        </div>
      </aside>

      {/* Right Obsidian Auth Panel */}
      <main className="gymai-auth-panel">
        <div className="gymai-auth-corner">
          <ThemeToggle />
        </div>

        <div style={{ marginBottom: 24 }}>
          <Link to="/">
            <LogoWordmark size="lg" />
          </Link>
        </div>

        <section className="gymai-card gymai-auth-card">
          <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 700 }}>
            Đăng nhập tài khoản
          </h1>
          <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--text-secondary)" }}>
            Chào mừng bạn quay lại hành trình tập luyện chuẩn kỹ thuật.
          </p>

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

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="gymai-field">
              <label className="gymai-label" htmlFor="login-email">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                className="gymai-input"
                placeholder="ban@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="login-password">
                Mật khẩu
              </label>
              <input
                id="login-password"
                type="password"
                className="gymai-input"
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div style={{ marginTop: 6 }}>
              <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
                Đăng nhập
              </Button>
            </div>
          </form>

          <div className="gymai-demo-box">
            <p className="gymai-demo-box__title">
              Tài khoản dùng thử (Môi trường demo) · Mật khẩu: <strong>{DEMO_PASSWORD}</strong>
            </p>
            <div className="gymai-demo-grid">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="gymai-demo-btn"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(DEMO_PASSWORD);
                    setErrorCode(undefined);
                    setErrorMessage(undefined);
                  }}
                >
                  <span className="gymai-demo-btn__role">{acc.role}</span>
                  <span className="gymai-demo-btn__email">{acc.email}</span>
                </button>
              ))}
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
            Chưa có tài khoản?{" "}
            <Link to="/register" style={{ color: "var(--brand-orange-light)", fontWeight: 600 }}>
              Đăng ký ngay
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
