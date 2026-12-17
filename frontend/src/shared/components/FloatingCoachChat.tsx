import { useState, type FormEvent } from "react";
import { apiRequest } from "../api/httpClient";
import { Button } from "./Button";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

const QUICK_QUESTIONS = [
  "Tuần này tôi tập thế nào?",
  "Lỗi Squat gần nhất của tôi là gì?",
  "1RM Epley và cảnh báo hiện tại?",
];

export function FloatingCoachChat() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: "assistant",
      text: "Chào bạn. Hãy hỏi về lịch tập, chỉ số 1RM, lỗi từng rep hoặc cảnh báo tiến độ.",
    },
  ]);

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
          text: res.data?.answer || "Chưa có dữ liệu phản hồi cho câu hỏi này.",
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Vui lòng đăng nhập tài khoản Hội viên để truy vấn dữ liệu 1RM và lịch sử lỗi của bạn.",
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
          aria-label="Cửa sổ Trợ lý GymAI"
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
            <span style={{ fontSize: 14, fontWeight: 600 }}>Trợ lý GymAI</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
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
              Đóng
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
            {turns.map((t, idx) => (
              <div
                key={idx}
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  fontSize: 14,
                  lineHeight: 1.5,
                  background: t.role === "user" ? "var(--bg-demo-box)" : "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {t.text}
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
            {QUICK_QUESTIONS.map((item) => (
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
              placeholder="Nhập câu hỏi..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <Button type="submit" variant="primary" size="sm" loading={loading}>
              Gửi
            </Button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Mở Trợ lý GymAI"
        style={{
          position: "fixed",
          right: 24,
          bottom: 24,
          width: 48,
          height: 48,
          borderRadius: "999px",
          border: "1px solid var(--border-accent)",
          background: "var(--brand-orange)",
          color: "#ffffff",
          boxShadow: "var(--shadow-orange)",
          zIndex: 960,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "transform 160ms ease-out",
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
