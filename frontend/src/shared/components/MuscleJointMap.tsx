export type MuscleJointFocus = "squat" | "bench" | "deadlift" | "posture";

export interface MuscleJointMapProps {
  focus: MuscleJointFocus;
  highlightedLabel?: string;
}

interface FocusMeta {
  eyebrow: string;
  caption: string;
  targetTag: string;
}

const FOCUS_META: Record<MuscleJointFocus, FocusMeta> = {
  squat: {
    eyebrow: "Bản đồ cơ & khớp · Squat",
    caption: "Vùng chịu lực: Đùi trước · Điểm chú ý: Khớp gối",
    targetTag: "Đùi trước & khớp gối",
  },
  bench: {
    eyebrow: "Bản đồ cơ & khớp · Bench Press",
    caption: "Vùng chịu lực: Ngực & vai · Điểm chú ý: Khuỷu tay",
    targetTag: "Ngực, vai & khuỷu tay",
  },
  deadlift: {
    eyebrow: "Bản đồ cơ & khớp · Deadlift",
    caption: "Vùng chịu lực: Đùi sau & mông · Điểm chú ý: Lưng dưới",
    targetTag: "Đùi sau, mông & lưng dưới",
  },
  posture: {
    eyebrow: "Bản đồ trục tư thế",
    caption: "Vùng kiểm tra: Cổ, vai & cột sống",
    targetTag: "Cổ, vai & cột sống",
  },
};

export function MuscleJointMap({ focus, highlightedLabel }: MuscleJointMapProps) {
  const meta = FOCUS_META[focus];
  const captionText = highlightedLabel ?? meta.caption;

  return (
    <div className="gymai-muscle-map" data-muscle-focus={focus}>
      <div className="gymai-muscle-map__stage">
        <svg
          className="gymai-muscle-map__svg"
          viewBox="0 0 180 260"
          role="img"
          aria-label={`${meta.eyebrow} — ${captionText}`}
        >
          <defs>
            <filter id={`gymai-joint-glow-${focus}`} x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`gymai-muscle-tint-${focus}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-orange)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--brand-orange)" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          {/* Subtle vertical center alignment line */}
          <line
            x1="90"
            y1="14"
            x2="90"
            y2="246"
            className="gymai-muscle-map__axis"
            strokeDasharray="3 4"
          />

          {/* Minimalist anatomical silhouette */}
          <g className="gymai-muscle-map__body">
            {/* Head */}
            <circle cx="90" cy="30" r="14" />
            {/* Neck */}
            <path d="M84 44 L84 54 L96 54 L96 44" />
            {/* Shoulders & Torso */}
            <path d="M54 62 Q90 50 126 62 L118 118 Q114 132 110 138 L70 138 Q66 132 62 118 Z" />
            {/* Left Arm */}
            <path d="M54 62 L40 98 L34 134 Q33 140 39 140 L45 138 L52 104 L60 76" />
            {/* Right Arm */}
            <path d="M126 62 L140 98 L146 134 Q147 140 141 140 L135 138 L128 104 L120 76" />
            {/* Pelvis & Legs */}
            <path d="M70 138 L62 192 L66 238 Q66 244 74 244 L80 244 L83 192 L90 156 L97 192 L100 244 L106 244 Q114 244 114 238 L118 192 L110 138 Z" />
          </g>

          {/* Focus-specific muscle tint + glowing Flame Orange joint markers */}
          {focus === "squat" && (
            <g>
              {/* Quads / glutes soft tint */}
              <path
                d="M70 138 L63 186 L83 186 L88 150 Z"
                fill={`url(#gymai-muscle-tint-${focus})`}
                stroke="var(--brand-orange)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <path
                d="M110 138 L117 186 L97 186 L92 150 Z"
                fill={`url(#gymai-muscle-tint-${focus})`}
                stroke="var(--brand-orange)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              {/* Glowing Flame Orange knee joint markers */}
              <circle
                cx="73"
                cy="192"
                r="11"
                fill="rgba(255, 90, 31, 0.16)"
                stroke="#ff5a1f"
                strokeWidth="1.5"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="73" cy="192" r="4" fill="#ff5a1f" />
              <circle
                cx="107"
                cy="192"
                r="11"
                fill="rgba(255, 90, 31, 0.16)"
                stroke="#ff5a1f"
                strokeWidth="1.5"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="107" cy="192" r="4" fill="#ff5a1f" />
            </g>
          )}

          {focus === "bench" && (
            <g>
              {/* Chest & front shoulders soft tint */}
              <path
                d="M57 64 Q90 54 123 64 L117 94 Q90 100 63 94 Z"
                fill={`url(#gymai-muscle-tint-${focus})`}
                stroke="var(--brand-orange)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              {/* Glowing Flame Orange elbow joint circles */}
              <circle
                cx="45"
                cy="101"
                r="10"
                fill="rgba(255, 90, 31, 0.16)"
                stroke="#ff5a1f"
                strokeWidth="1.5"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="45" cy="101" r="3.8" fill="#ff5a1f" />
              <circle
                cx="135"
                cy="101"
                r="10"
                fill="rgba(255, 90, 31, 0.16)"
                stroke="#ff5a1f"
                strokeWidth="1.5"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="135" cy="101" r="3.8" fill="#ff5a1f" />
            </g>
          )}

          {focus === "deadlift" && (
            <g>
              {/* Glutes & hamstrings soft tint */}
              <path
                d="M68 134 Q90 128 112 134 L116 184 L96 184 L90 154 L84 184 L64 184 Z"
                fill={`url(#gymai-muscle-tint-${focus})`}
                stroke="var(--brand-orange)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              {/* Glowing Flame Orange lumbar spine highlight */}
              <rect
                x="82"
                y="102"
                width="16"
                height="28"
                rx="8"
                fill="rgba(255, 90, 31, 0.2)"
                stroke="#ff5a1f"
                strokeWidth="1.6"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <line
                x1="90"
                y1="106"
                x2="90"
                y2="126"
                stroke="#ff5a1f"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          )}

          {focus === "posture" && (
            <g>
              {/* Neck & upper-back soft tint */}
              <path
                d="M78 46 L102 46 L118 64 L112 90 L68 90 L62 64 Z"
                fill={`url(#gymai-muscle-tint-${focus})`}
                stroke="var(--brand-orange)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              {/* Spine line */}
              <line
                x1="90"
                y1="48"
                x2="90"
                y2="128"
                stroke="#ff5a1f"
                strokeWidth="2"
                strokeDasharray="3 3"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              {/* Glowing Flame Orange cervical & shoulder markers */}
              <circle
                cx="90"
                cy="49"
                r="8"
                fill="rgba(255, 90, 31, 0.18)"
                stroke="#ff5a1f"
                strokeWidth="1.5"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="90" cy="49" r="3.4" fill="#ff5a1f" />
              <circle
                cx="60"
                cy="64"
                r="8"
                fill="rgba(255, 90, 31, 0.16)"
                stroke="#ff5a1f"
                strokeWidth="1.4"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="60" cy="64" r="3.2" fill="#ff5a1f" />
              <circle
                cx="120"
                cy="64"
                r="8"
                fill="rgba(255, 90, 31, 0.16)"
                stroke="#ff5a1f"
                strokeWidth="1.4"
                filter={`url(#gymai-joint-glow-${focus})`}
              />
              <circle cx="120" cy="64" r="3.2" fill="#ff5a1f" />
            </g>
          )}
        </svg>
      </div>

      <div className="gymai-muscle-map__info">
        <div className="gymai-muscle-map__eyebrow">{meta.eyebrow}</div>
        <div className="gymai-muscle-map__caption">{captionText}</div>
        <div className="gymai-muscle-map__legend">
          <span className="gymai-muscle-map__dot gymai-muscle-map__dot--muscle" aria-hidden="true" />
          <span>Nhóm cơ chính</span>
          <span className="gymai-muscle-map__dot gymai-muscle-map__dot--joint" aria-hidden="true" />
          <span>Điểm khớp cần chú ý ({meta.targetTag})</span>
        </div>
      </div>
    </div>
  );
}
