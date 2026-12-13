import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { useAuth } from "./AuthContext";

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
    <div className="gymai-auth-page">
      <div style={{ marginBottom: 28 }}>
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

        <p
          style={{
            margin: "22px 0 0",
            textAlign: "center",
            fontSize: 14,
            color: "var(--text-secondary)",
          }}
        >
          Chưa có tài khoản?{" "}
          <Link to="/register" style={{ color: "var(--sage-200)", fontWeight: 600 }}>
            Đăng ký ngay
          </Link>
        </p>
      </section>
    </div>
  );
}
