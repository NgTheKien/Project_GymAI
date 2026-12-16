import { useId } from "react";

export interface LogoWordmarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const DIMENSIONS = {
  sm: { width: 108, height: 28 },
  md: { width: 136, height: 35 },
  lg: { width: 176, height: 46 },
} as const;

/**
 * Heavy blocky condensed GYMAI wordmark with a negative-space flexing athlete silhouette
 * carved across the Y-M letterforms (inspired by the POWER GYM CENTER stencil emblem).
 * Uses React useId() so multiple logos on the same page never collide on SVG mask IDs.
 */
export function LogoWordmark({ size = "md", className = "" }: LogoWordmarkProps) {
  const maskId = useId();
  const dim = DIMENSIONS[size];

  return (
    <span
      className={`gymai-wordmark gymai-wordmark--${size} ${className}`.trim()}
      aria-label="GymAI"
    >
      <svg
        width={dim.width}
        height={dim.height}
        viewBox="0 0 264 68"
        fill="none"
        role="img"
        aria-label="GymAI"
        style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="264" height="68" fill="white" />
            {/* Negative-space flexing bodybuilder silhouette carved cleanly across Y & M */}
            <path
              d="
                M 81 66
                C 82 58, 83 52, 81 48
                C 74 49, 67 48, 63 44
                C 58 39, 57 30, 61 21
                C 63 17, 67 15, 70 17
                C 72 19, 71 23, 68 25
                C 66 27, 67 32, 70 34
                C 73 36, 77 33, 81 30
                C 83 28, 84 25, 84 23
                C 80 21, 79 16, 81 13
                L 77 12 L 82 9 L 79 7 L 86 7 L 91 5 L 90 9
                C 95 10, 98 14, 97 20
                C 96 23, 94 25, 92 26
                C 97 27, 102 25, 107 20
                C 110 17, 113 13, 114 9
                C 112 8, 109 9, 106 8
                C 103 6, 104 2, 108 1
                C 115 0, 124 4, 128 11
                C 132 18, 130 28, 123 35
                C 118 40, 111 43, 105 45
                C 102 50, 99 55, 99 61
                L 100 66
                Z
              "
              fill="black"
            />
          </mask>
        </defs>

        <g mask={`url(#${maskId})`}>
          {/* G — heavy condensed block with crisp counter slits */}
          <path
            d="M4 6 C4 3 7 1 11 1 H49 C53 1 56 3 56 6 V22 H38 V15 H22 V53 H38 V40 H29 V28 H56 V61 C56 64 53 66 49 66 H11 C7 66 4 64 4 61 Z"
            fill="var(--wordmark-gym, #f4f4f5)"
          />

          {/* Y — solid condensed block (host for left side of athlete negative space) */}
          <path
            d="M60 6 C60 3 63 1 67 1 H107 C111 1 114 3 114 6 V61 C114 64 111 66 107 66 H67 C63 66 60 64 60 61 Z"
            fill="var(--wordmark-gym, #f4f4f5)"
          />

          {/* M — heavy triple-pillar condensed block with narrow vertical slits */}
          <path
            d="M118 6 C118 3 121 1 125 1 H173 C177 1 180 3 180 6 V61 C180 64 177 66 173 66 H162 V28 L158 28 V66 H141 V28 L137 28 V66 H125 C121 66 118 64 118 61 Z"
            fill="var(--wordmark-gym, #f4f4f5)"
          />

          {/* A — heavy condensed Flame Orange block */}
          <path
            d="M185 6 C185 3 188 1 192 1 H228 C232 1 235 3 235 6 V61 C235 64 232 66 228 66 H215 V45 H205 V66 H192 C188 66 185 64 185 61 Z M205 15 V33 H215 V15 Z"
            fill="var(--brand-orange, #ff5a1f)"
          />

          {/* I — heavy condensed Flame Orange pillar */}
          <rect
            x="240"
            y="1"
            width="20"
            height="65"
            rx="5"
            fill="var(--brand-orange, #ff5a1f)"
          />
        </g>
      </svg>
    </span>
  );
}
