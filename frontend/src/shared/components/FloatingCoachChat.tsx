import { useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation } from "react-router-dom";
import { apiRequest } from "../api/httpClient";
import { useLocale, type Locale } from "../i18n/LocaleContext";
import { Button } from "./Button";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

function getContextualPrompts(pathname: string, locale: Locale): string[] {
  const isEn = locale === "en";
  if (pathname.startsWith("/atlas")) {
    return isEn
      ? [
          "How to set up camera for Squat?",
          "Bench Press elbow angle target?",
          "Deadlift bar path cue?",
        ]
      : [
          "Cách đặt máy quay Squat?",
          "Góc khuỷu tay Bench Press chuẩn?",
          "Lưu ý đường đòn Deadlift?",
        ];
  }
  if (pathname.startsWith("/app/logs")) {
    return isEn
      ? [
          "Example natural-language workout log",
          "How is Epley 1RM calculated?",
          "When should I take a deload?",
        ]
      : [
          "Ví dụ ghi nhật ký tiếng Việt",
          "Công thức tính 1RM Epley?",
          "Khi nào nên giảm tải (deload)?",
        ];
  }
  if (pathname === "/") {
    return isEn
      ? [
          "Does GymAI upload raw video to the server?",
          "Which 3 lifts are scored in detail?",
          "How does PT verification work?",
        ]
      : [
          "GymAI có tải video gốc lên server không?",
          "GymAI chấm chi tiết 3 bài nào?",
          "Quy trình PT duyệt kỹ thuật ra sao?",
        ];
  }
  return isEn
    ? [
        "How was my training this week?",
        "What was my latest Squat fault?",
        "Current Epley 1RM & alerts?",
      ]
    : [
        "Tuần này tôi tập thế nào?",
        "Lỗi Squat gần nhất của tôi là gì?",
        "1RM Epley và cảnh báo hiện tại?",
      ];
}

export function FloatingCoachChat() {
  const { pathname } = useLocation();
  const { locale, t } = useLocale();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/onboarding" ||
    pathname === "/privacy" ||
    pathname === "/terms"
  ) {
    return null;
  }

  const welcomeText = t(
    "Chào bạn. Hãy hỏi về lịch tập, chỉ số 1RM, lỗi từng rep hoặc cách đặt góc quay.",
    "Hi there. Ask about your workout schedule, Epley 1RM, rep faults, or camera setup."
  );

  const quickPrompts = getContextualPrompts(pathname, locale);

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
          text:
            res.data?.answer ||
            t(
              "Chưa có dữ liệu phản hồi cho câu hỏi này.",
              "No response data for this question yet."
            ),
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
      <AnimatePresence>
        {open && (
          <motion.section
            key="gymai-coach-popover"
            className="gymai-coach-window"
            aria-label={t("Cửa sổ Trợ lý GymAI", "GymAI Assistant Window")}
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: "fixed",
              right: 24,
              bottom: 84,
              width: "min(390px, calc(100vw - 24px))",
              maxHeight: 480,
              borderRadius: 16,
              background: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
              boxShadow: "0 8px 28px rgba(20, 20, 19, 0.12)",
              zIndex: 950,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <header
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid var(--border-hairline)",
                background: "var(--bg-surface)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "9999px",
                    background: "var(--brand-pine)",
                  }}
                />
                <span style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-primary)" }}>
                  {t("Trợ lý GymAI", "GymAI Assistant")}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("Đóng khung chat", "Close chat")}
                style={{
                  background: "transparent",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: 8,
                  color: "var(--ink-secondary)",
                  padding: "4px 10px",
                  fontSize: 12.5,
                  fontWeight: 500,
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
                background: "var(--bg-surface)",
              }}
            >
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  background: "var(--bg-canvas)",
                  border: "1px solid var(--border-hairline)",
                  color: "var(--ink-primary)",
                }}
              >
                {welcomeText}
              </div>

              {turns.map((turn, idx) => {
                const isUser = turn.role === "user";
                return (
                  <div
                    key={idx}
                    style={{
                      alignSelf: isUser ? "flex-end" : "flex-start",
                      maxWidth: "88%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      fontSize: 13.5,
                      lineHeight: 1.5,
                      background: isUser ? "var(--btn-primary)" : "var(--bg-canvas)",
                      border: isUser ? "none" : "1px solid var(--border-hairline)",
                      color: isUser ? "var(--btn-primary-ink)" : "var(--ink-primary)",
                    }}
                  >
                    {turn.text}
                  </div>
                );
              })}

              {loading && (
                <div
                  className="inline-flex items-center gap-1.5 self-start rounded-lg border px-3 py-2 text-xs"
                  style={{
                    background: "var(--bg-canvas)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-muted)",
                  }}
                  role="status"
                  aria-live="polite"
                >
                  <span aria-hidden="true">•••</span>
                  <span>{t("Đang trả lời...", "Thinking...")}</span>
                </div>
              )}
            </div>

            <div
              style={{
                padding: "8px 14px",
                borderTop: "1px solid var(--border-hairline)",
                display: "flex",
                gap: 6,
                flexWrap: "wrap",
                background: "var(--bg-surface)",
              }}
            >
              {quickPrompts.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => void sendQuestion(item)}
                  className="rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer text-left"
                  style={{
                    background: "var(--bg-canvas)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-secondary)",
                    transition: "border-color var(--ease-ui), color var(--ease-ui)",
                  }}
                >
                  {item}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              style={{
                padding: 12,
                borderTop: "1px solid var(--border-hairline)",
                display: "flex",
                gap: 8,
                background: "var(--bg-surface)",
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
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        data-volt-btn="true"
        className="gymai-coach-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("Mở Trợ lý GymAI", "Open GymAI Assistant")}
        aria-expanded={open}
        style={{
          position: "fixed",
          right: 20,
          bottom: 20,
          width: 48,
          height: 48,
          borderRadius: "9999px",
          border: "1px solid var(--border-strong)",
          background: "var(--btn-primary)",
          color: "var(--btn-primary-ink)",
          boxShadow: "0 6px 20px rgba(20, 20, 19, 0.16)",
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
