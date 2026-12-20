import type { PostureViewType } from "../../modules/posture/postureApi";

export interface CameraGuideProps {
  viewType: PostureViewType;
  landmarkCount?: number;
  extracting?: boolean;
  badgeLabel?: string;
  hintText?: string;
  emptyLabel?: string;
}

const CHECKLIST_ITEMS = [
  {
    step: "01",
    title: "Đặt máy ngang hông",
    detail: "Cách người 2–2,5m, giữ ống kính thẳng góc không nghiêng.",
  },
  {
    step: "02",
    title: "Đủ toàn thân từ đầu đến cổ chân",
    detail: "Đứng tự nhiên, thả lỏng hai vai trong khung căn chỉnh.",
  },
  {
    step: "03",
    title: "Ánh sáng rõ, nền gọn",
    detail: "Tránh ngược sáng và mặc trang phục ôm vừa người.",
  },
] as const;

export function CameraGuide({
  viewType,
  landmarkCount = 0,
  extracting = false,
  badgeLabel,
  hintText,
  emptyLabel = "Chưa có ảnh",
}: CameraGuideProps) {
  const ready = landmarkCount >= 33;
  const readinessLabel = extracting
    ? "Đang nhận diện 33 khớp..."
    : ready
      ? "Đủ 33 khớp · Sẵn sàng phân tích"
      : emptyLabel;

  return (
    <div className="gymai-camera-guide" data-view={viewType}>
      <div className="gymai-camera-guide__stage">
        {/* AR corner brackets */}
        <span className="gymai-ar-corner gymai-ar-corner--tl" aria-hidden="true" />
        <span className="gymai-ar-corner gymai-ar-corner--tr" aria-hidden="true" />
        <span className="gymai-ar-corner gymai-ar-corner--bl" aria-hidden="true" />
        <span className="gymai-ar-corner gymai-ar-corner--br" aria-hidden="true" />

        {/* Top overlay row (wraps cleanly on narrow mobile screens) */}
        <div className="gymai-camera-guide__topbar">
          <div
            className={`gymai-readiness-pill ${
              ready
                ? "gymai-readiness-pill--ready"
                : extracting
                  ? "gymai-readiness-pill--busy"
                  : ""
            }`}
            role="status"
            aria-live="polite"
          >
            <span className="gymai-readiness-pill__dot" aria-hidden="true" />
            <span>{readinessLabel}</span>
          </div>

          <div className="gymai-camera-guide__angle-badge">
            {badgeLabel ?? (viewType === "FRONT" ? "Góc nhìn trước" : "Góc nhìn nghiêng")}
          </div>
        </div>

        {/* Posture silhouette SVG */}
        <svg
          className="gymai-camera-guide__svg"
          viewBox="0 0 240 340"
          fill="none"
          role="img"
          aria-label={
            viewType === "FRONT"
              ? "Khung căn chỉnh tư thế nhìn chính diện"
              : "Khung căn chỉnh tư thế nhìn nghiêng"
          }
        >
          {/* Vertical posture plumb line */}
          <line
            x1="120"
            y1="16"
            x2="120"
            y2="324"
            stroke="rgba(184, 242, 44, 0.45)"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
          {/* Horizontal shoulder & hip alignment guides */}
          <line
            x1="46"
            y1="92"
            x2="194"
            y2="92"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <line
            x1="56"
            y1="176"
            x2="184"
            y2="176"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {viewType === "FRONT" ? (
            <g>
              {/* Head */}
              <circle
                cx="120"
                cy="52"
                r="18"
                stroke="#B8F22C"
                strokeWidth="2"
                fill="rgba(184, 242, 44, 0.08)"
              />
              {/* Neck */}
              <line
                x1="120"
                y1="70"
                x2="120"
                y2="90"
                stroke="rgba(255, 255, 255, 0.55)"
                strokeWidth="2"
              />
              {/* Torso silhouette */}
              <path
                d="M84 92 Q120 86 156 92 L144 176 L96 176 Z"
                stroke="#B8F22C"
                strokeWidth="2"
                fill="rgba(184, 242, 44, 0.08)"
                strokeLinejoin="round"
              />
              {/* Arms */}
              <path
                d="M84 94 L68 142 L62 192"
                stroke="rgba(255, 255, 255, 0.72)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M156 94 L172 142 L178 192"
                stroke="rgba(255, 255, 255, 0.72)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Legs */}
              <path
                d="M102 176 L98 242 L95 304"
                stroke="rgba(255, 255, 255, 0.72)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M138 176 L142 242 L145 304"
                stroke="rgba(255, 255, 255, 0.72)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Key joint dots */}
              {[
                [120, 52],
                [84, 92],
                [156, 92],
                [68, 142],
                [172, 142],
                [102, 176],
                [138, 176],
                [98, 242],
                [142, 242],
                [95, 304],
                [145, 304],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r="4"
                  fill="#B8F22C"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          ) : (
            <g>
              {/* Side profile head */}
              <circle
                cx="124"
                cy="52"
                r="17"
                stroke="#B8F22C"
                strokeWidth="2"
                fill="rgba(184, 242, 44, 0.08)"
              />
              {/* Ear alignment marker */}
              <circle cx="120" cy="54" r="3.5" fill="#ffffff" />
              {/* Spine / torso profile */}
              <path
                d="M120 69 L120 92 Q108 134 118 176"
                stroke="#B8F22C"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M108 92 C100 120 102 150 112 176 L132 176 C138 148 138 118 130 92 Z"
                stroke="rgba(184, 242, 44, 0.7)"
                strokeWidth="1.6"
                fill="rgba(184, 242, 44, 0.08)"
              />
              {/* Side arm */}
              <path
                d="M120 94 L118 144 L124 192"
                stroke="rgba(255, 255, 255, 0.72)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Side leg */}
              <path
                d="M120 176 L124 242 L120 304 L138 308"
                stroke="rgba(255, 255, 255, 0.75)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Key joint dots */}
              {[
                [120, 54],
                [120, 92],
                [118, 144],
                [124, 192],
                [120, 176],
                [124, 242],
                [120, 304],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r="4"
                  fill="#B8F22C"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          )}
        </svg>

        <p className="gymai-camera-guide__hint">
          {hintText ?? (
            <>
              Chọn ảnh toàn thân hoặc nhấn <strong>Dùng ảnh mẫu thử ngay</strong> để
              xem hệ thống vẽ khung xương 33 khớp.
            </>
          )}
        </p>
      </div>

      {/* 3-step checklist */}
      <ol className="gymai-camera-checklist" aria-label="Hướng dẫn góc chụp chuẩn">
        {CHECKLIST_ITEMS.map((item) => (
          <li key={item.step} className="gymai-camera-checklist__item">
            <span className="gymai-camera-checklist__step">{item.step}</span>
            <div>
              <div className="gymai-camera-checklist__title">{item.title}</div>
              <div className="gymai-camera-checklist__detail">{item.detail}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
