import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { Button } from "../../shared/components/Button";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { useAuth } from "./AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorCode, setErrorCode] = useState<MessageCode | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCode(undefined);
    setErrorMessage(undefined);

    if (password.length < 6) {
      setErrorMessage("Mật khẩu cần tối thiểu 6 ký tự.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate("/member/profile", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setErrorCode("MSG-08");
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage("Không thể đăng ký lúc này. Vui lòng thử lại.");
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
          Tạo tài khoản mới
        </h1>
        <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--text-secondary)" }}>
          Đăng ký hội viên để bắt đầu phân tích kỹ thuật và lưu tiến độ tập luyện.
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
            <label className="gymai-label" htmlFor="register-name">
              Họ và tên
            </label>
            <input
              id="register-name"
              type="text"
              className="gymai-input"
              placeholder="Nguyễn Văn An"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="gymai-field">
            <label className="gymai-label" htmlFor="register-email">
              Email
            </label>
            <input
              id="register-email"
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
            <label className="gymai-label" htmlFor="register-password">
              Mật khẩu
            </label>
            <input
              id="register-password"
              type="password"
              className="gymai-input"
              placeholder="Tối thiểu 6 ký tự"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <div style={{ marginTop: 6 }}>
            <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
              Đăng ký hội viên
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
          Đã có tài khoản?{" "}
          <Link to="/login" style={{ color: "var(--sage-200)", fontWeight: 600 }}>
            Đăng nhập
          </Link>
        </p>
      </section>
    </div>
  );
}
