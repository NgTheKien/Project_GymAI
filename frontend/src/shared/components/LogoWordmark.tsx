export interface LogoWordmarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const MARK_SIZE = {
  sm: { width: 26, height: 22 },
  md: { width: 32, height: 26 },
  lg: { width: 40, height: 32 },
} as const;

/**
 * Geometric negative-space GymAI emblem inspired by bold athletic stencil typography:
 * solid condensed G-block with a crisp negative-space squat keypoint angle cutout (hip -> knee -> ankle).
 * Adapts automatically between Burgundy (#790B13) on Cream/White and Warm Cream (#FFF0DC) on Dark surfaces.
 */
export function LogoWordmark({ size = "md", className = "" }: LogoWordmarkProps) {
  const dim = MARK_SIZE[size];

  return (
    <span
      className={`gymai-wordmark gymai-wordmark--${size} ${className}`.trim()}
      aria-label="GymAI"
    >
      <svg
        className="gymai-wordmark__mark"
        width={dim.width}
        height={dim.height}
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <mask id={`gymai-cutout-${size}`}>
            <rect x="0" y="0" width="36" height="28" fill="white" />
            {/* Negative-space squat-angle skeleton cutout (hip -> knee -> ankle + arc) */}
            <path
              d="M11 7.5 L22.5 14 L13.5 22.5"
              stroke="black"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M18.2 11.6 A5.5 5.5 0 0 1 17.5 18.8"
              stroke="black"
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="11" cy="7.5" r="2.1" fill="black" />
            <circle cx="22.5" cy="14" r="2.3" fill="black" />
            <circle cx="13.5" cy="22.5" r="2.1" fill="black" />
          </mask>
        </defs>
        <rect
          x="1"
          y="1"
          width="34"
          height="26"
          rx="5"
          fill="currentColor"
          mask={`url(#gymai-cutout-${size})`}
        />
      </svg>
      <span className="gymai-wordmark__text">
        <span className="gymai-wordmark__gym">GYM</span>
        <span className="gymai-wordmark__ai">AI</span>
      </span>
    </span>
  );
}
