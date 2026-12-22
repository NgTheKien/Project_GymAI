import { useLocale } from "../i18n/LocaleContext";

interface CaptureGuideBannerProps {
  mode: "POSTURE" | "VIDEO";
  angleHintVi: string;
  angleHintEn: string;
}

export function CaptureGuideBanner({
  mode,
  angleHintVi,
  angleHintEn,
}: CaptureGuideBannerProps) {
  const { t } = useLocale();

  return (
    <div
      className="gymai-card"
      style={{
        padding: "12px 16px",
        marginBottom: 14,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0 }}
        >
          <rect
            x="1.5"
            y="1.5"
            width="33"
            height="33"
            rx="8"
            stroke="var(--border-strong)"
            strokeWidth="1.25"
            fill="var(--bg-surface)"
          />
          <circle cx="18" cy="11.5" r="2.75" stroke="var(--brand-pine)" strokeWidth="1.5" />
          <path
            d="M18 15v8.5M12.5 18.5h11M18 23.5l-3.5 6M18 23.5l3.5 6"
            stroke="var(--text-primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
            {mode === "POSTURE"
              ? t("Hướng dẫn đặt góc chụp chuẩn", "Camera angle guide")
              : t("Hướng dẫn đặt góc quay bài tập", "Workout camera placement")}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.45 }}>
            {t(angleHintVi, angleHintEn)}
          </div>
        </div>
      </div>

      <span
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: "var(--brand-pine)",
          border: "1px solid var(--border-accent)",
          background: "var(--brand-pine-soft)",
          borderRadius: 999,
          padding: "4px 10px",
          whiteSpace: "nowrap",
        }}
      >
        {t("BR-02 · 0 upload ảnh/video gốc", "BR-02 · 0 raw media uploaded")}
      </span>
    </div>
  );
}
