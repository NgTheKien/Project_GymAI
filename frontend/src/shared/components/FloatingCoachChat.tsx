import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { apiRequest } from "../api/httpClient";
import { useLocale } from "../i18n/LocaleContext";
import { Button } from "./Button";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

const QUICK_QUESTIONS = {
  vi: [
    "Tuần này tôi tập thế nào?",
    "Lỗi Squat gần nhất của tôi là gì?",
    "1RM Epley và cảnh báo hiện tại?",
  ],
  en: [
    "How was my training this week?",
    "What was my latest Squat fault?",
    "Current Epley 1RM & alerts?",
  ],
} as const;

export function FloatingCoachChat() {
  const { pathname } = useLocation();
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  if (pathname === "/login" || pathname === "/register") {
    return null;
  }

  const welcomeText = t(
    "Chào bạn. Hãy hỏi về lịch tập, chỉ số 1RM, lỗi từng rep hoặc cảnh báo tiến độ.",
    "Hi there. Ask about your workout schedule, Epley 1RM, rep faults, or progress alerts."
  );

  const sendQuestion = async (raw: string) => {
    const q = raw.trim();
    if (!q || loading) return;
    setTurns((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);
    try {
      const res = await apiRequest<{ answer: string }>("/api/v1/assistant/ask", {
        method: "POST",
        body: JSON.stringify({ question: q }),
      });
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.data?.answer || t("Chưa có dữ liệu phản hồi cho câu hỏi này.", "No response data for this question yet."),
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: t(
            "Vui lòng đăng nhập tài khoản Hội viên để truy vấn dữ liệu 1RM và lịch sử lỗi của bạn.",
            "Please sign in as a Member to query your live 1RM metrics and rep fault history."
          ),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(question);
  };

  return (
    <>
      {open && (
        <section
          className="gymai-coach-window"
          aria-label={t("Cửa sổ Trợ lý GymAI", "GymAI Assistant Window")}
          style={{
            position: "fixed",
            right: 24,
            bottom: 84,
            width: "min(380px, calc(100vw - 32px))",
            maxHeight: 460,
            borderRadius: 12,
            background: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            boxShadow: "var(--shadow-elevated)",
            zIndex: 950,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <header
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid var(--border-subtle)",
              background: "var(--bg-surface)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 600 }}>{t("Trợ lý GymAI", "GymAI Assistant")}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("Đóng khung chat", "Close chat")}
              style={{
                background: "transparent",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                color: "var(--text-secondary)",
                padding: "4px 10px",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {t("Đóng", "Close")}
            </button>
          </header>

          <div
            style={{
              padding: 16,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              flex: 1,
            }}
          >
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                fontSize: 14,
                lineHeight: 1.5,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              {welcomeText}
            </div>
            {turns.map((turn, idx) => (
              <div
                key={idx}
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  fontSize: 14,
                  lineHeight: 1.5,
                  background: turn.role === "user" ? "var(--bg-demo-box)" : "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {turn.text}
              </div>
            ))}
          </div>

          <div
            style={{
              padding: "8px 16px",
              borderTop: "1px solid var(--border-row)",
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
              background: "var(--bg-surface)",
            }}
          >
            {QUICK_QUESTIONS[locale].map((item) => (
              <button
                key={item}
                type="button"
                className="gymai-voice-box__pill"
                style={{ fontSize: 12 }}
                onClick={() => void sendQuestion(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              padding: 12,
              borderTop: "1px solid var(--border-subtle)",
              display: "flex",
              gap: 8,
              background: "var(--bg-card)",
            }}
          >
            <input
              type="text"
              className="gymai-input"
              placeholder={t("Nhập câu hỏi...", "Ask a question...")}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <Button type="submit" variant="primary" size="sm" loading={loading}>
              {t("Gửi", "Send")}
            </Button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="gymai-coach-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("Mở Trợ lý GymAI", "Open GymAI Assistant")}
        style={{
          position: "fixed",
          right: 20,
          bottom: 20,
          width: 44,
          height: 44,
          borderRadius: "9999px",
          border: "1px solid var(--border-strong)",
          background: "var(--btn-primary)",
          color: "var(--btn-primary-ink)",
          boxShadow: "var(--shadow-elevated)",
          zIndex: 960,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "background-color var(--ease-ui), border-color var(--ease-ui)",
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>
    </>
  );
}
