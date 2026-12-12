export function App() {
  return (
    <main
      style={{
        maxWidth: 1120,
        margin: "0 auto",
        padding: "64px 24px",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 64,
        }}
      >
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>
          Gym<span style={{ color: "var(--sage-300)" }}>AI</span>
        </div>
        <span
          style={{
            fontSize: 13,
            color: "var(--text-secondary)",
            border: "1px solid var(--border-subtle)",
            padding: "6px 14px",
            borderRadius: "var(--radius-pill)",
          }}
        >
          Phiên bản nền tảng · Tuần 1
        </span>
      </header>

      <section
        style={{
          background: "var(--bg-card)",
          border: "1.25px solid var(--border-subtle)",
          borderRadius: "var(--radius-card)",
          boxShadow: "var(--shadow-elevated)",
          padding: "48px 40px",
        }}
      >
        <h1 style={{ fontSize: 44, lineHeight: 1.15, margin: "0 0 16px" }}>
          Tập đúng kỹ thuật.{" "}
          <span style={{ color: "var(--sage-300)" }}>Tiến bộ rõ ràng.</span>
        </h1>
        <p style={{ color: "var(--text-secondary)", maxWidth: 640, lineHeight: 1.65 }}>
          Phân tích góc khớp Squat, Bench Press, Deadlift trực tiếp trên trình duyệt, ghi
          nhật ký tập bằng tiếng Việt tự nhiên và nhận duyệt chéo từ huấn luyện viên.
        </p>
      </section>
    </main>
  );
}
