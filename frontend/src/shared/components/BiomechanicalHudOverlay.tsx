import { useEffect, useState } from "react";

export type HudExercisePreset = "squat" | "bench" | "deadlift";

export interface BiomechanicalHudOverlayProps {
  preset: HudExercisePreset;
  compact?: boolean;
}

interface HudJointCheckpoint {
  stepLabel: string;
  tag: string;
  angleText: string;
  /* Joint coordinates inside 400x400 viewBox */
  p1: [number, number];
  vertex: [number, number];
  p2: [number, number];
  /* Arc path centered around vertex */
  arcPath: string;
  /* Leader line end + coordinate tag box */
  leaderEnd: [number, number];
  tagPos: [number, number];
  tagWidth: number;
  /* Secondary anchor node for biomechanical realism */
  extraJoint?: [number, number];
}

const HUD_SEQUENCES: Record<HudExercisePreset, [HudJointCheckpoint, HudJointCheckpoint, HudJointCheckpoint]> = {
  squat: [
    {
      stepLabel: "Bước 1/3 · Khớp gối · 88°",
      tag: "Gối · 88°",
      angleText: "88°",
      p1: [168, 178],
      vertex: [222, 246],
      p2: [204, 338],
      arcPath: "M 205 224 A 28 28 0 0 1 216 274",
      leaderEnd: [282, 214],
      tagPos: [282, 198],
      tagWidth: 102,
      extraJoint: [188, 108],
    },
    {
      stepLabel: "Bước 2/3 · Độ sâu hông",
      tag: "Hông · 92°",
      angleText: "92°",
      p1: [184, 106],
      vertex: [168, 184],
      p2: [224, 246],
      arcPath: "M 173 158 A 26 26 0 0 1 189 201",
      leaderEnd: [248, 152],
      tagPos: [248, 136],
      tagWidth: 108,
      extraJoint: [204, 338],
    },
    {
      stepLabel: "Bước 3/3 · Lưng dưới trung lập",
      tag: "Lưng dưới · 6°",
      angleText: "6°",
      p1: [194, 88],
      vertex: [176, 152],
      p2: [166, 212],
      arcPath: "M 182 128 A 24 24 0 0 1 172 176",
      leaderEnd: [242, 118],
      tagPos: [242, 102],
      tagWidth: 132,
      extraJoint: [220, 248],
    },
  ],
  bench: [
    {
      stepLabel: "Bước 1/3 · Khuỷu tay · 78°",
      tag: "Khuỷu tay · 78°",
      angleText: "78°",
      p1: [148, 184],
      vertex: [212, 224],
      p2: [236, 146],
      arcPath: "M 189 210 A 28 28 0 0 1 221 197",
      leaderEnd: [258, 250],
      tagPos: [258, 234],
      tagWidth: 130,
      extraJoint: [122, 206],
    },
    {
      stepLabel: "Bước 2/3 · Ổn định vai",
      tag: "Vai · 95%",
      angleText: "95%",
      p1: [112, 210],
      vertex: [152, 184],
      p2: [212, 224],
      arcPath: "M 134 196 A 24 24 0 0 1 174 198",
      leaderEnd: [226, 142],
      tagPos: [226, 126],
      tagWidth: 106,
      extraJoint: [236, 146],
    },
    {
      stepLabel: "Bước 3/3 · Quỹ đạo thanh tạ",
      tag: "Quỹ đạo · +2°",
      angleText: "+2°",
      p1: [236, 98],
      vertex: [236, 146],
      p2: [212, 224],
      arcPath: "M 236 122 A 24 24 0 0 0 228 168",
      leaderEnd: [262, 122],
      tagPos: [262, 106],
      tagWidth: 122,
      extraJoint: [148, 184],
    },
  ],
  deadlift: [
    {
      stepLabel: "Bước 1/3 · Lưng dưới · 18°",
      tag: "Lưng dưới · 18°",
      angleText: "18°",
      p1: [132, 166],
      vertex: [206, 208],
      p2: [256, 294],
      arcPath: "M 182 194 A 28 28 0 0 0 220 232",
      leaderEnd: [256, 164],
      tagPos: [256, 148],
      tagWidth: 132,
      extraJoint: [242, 356],
    },
    {
      stepLabel: "Bước 2/3 · Bản lề hông",
      tag: "Hông · 64°",
      angleText: "64°",
      p1: [146, 174],
      vertex: [222, 222],
      p2: [252, 304],
      arcPath: "M 200 208 A 26 26 0 0 0 232 246",
      leaderEnd: [266, 198],
      tagPos: [266, 182],
      tagWidth: 112,
      extraJoint: [242, 356],
    },
    {
      stepLabel: "Bước 3/3 · Khóa hông",
      tag: "Khóa hông · 178°",
      angleText: "178°",
      p1: [188, 118],
      vertex: [216, 210],
      p2: [236, 326],
      arcPath: "M 210 184 A 26 26 0 0 1 222 236",
      leaderEnd: [244, 150],
      tagPos: [244, 134],
      tagWidth: 140,
      extraJoint: [242, 356],
    },
  ],
};

export function BiomechanicalHudOverlay({
  preset,
  compact = false,
}: BiomechanicalHudOverlayProps) {
  const [stepIdx, setStepIdx] = useState<number>(0);

  useEffect(() => {
    setStepIdx(0);
  }, [preset]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % 3);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [preset]);

  const sequence = HUD_SEQUENCES[preset];
  const g = sequence[stepIdx] ?? sequence[0];

  return (
    <div
      className={`gymai-hud-overlay ${compact ? "gymai-hud-overlay--compact" : ""}`}
      data-hud-preset={preset}
      data-hud-step={stepIdx + 1}
      aria-hidden="true"
    >
      {/* Flame Orange Laser Scan Sweep */}
      <div className="gymai-hud-scan" />

      {/* 4 Corner Viewfinder Brackets */}
      <span className="gymai-hud-corner gymai-hud-corner--tl" />
      <span className="gymai-hud-corner gymai-hud-corner--tr" />
      <span className="gymai-hud-corner gymai-hud-corner--bl" />
      <span className="gymai-hud-corner gymai-hud-corner--br" />

      {/* Sequential Step-by-Step Checkpoint Pill */}
      {!compact && (
        <div className="gymai-hud-step-pill">
          <span className="gymai-hud-step-pill__dots">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`gymai-hud-step-pill__dot ${
                  i === stepIdx ? "gymai-hud-step-pill__dot--active" : ""
                }`}
              />
            ))}
          </span>
          <span className="gymai-hud-step-pill__text tabular-nums">{g.stepLabel}</span>
        </div>
      )}

      {/* Crisp SVG Joint Vector & Telemetry Reticle Layer */}
      <svg
        className="gymai-hud-svg"
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <filter id={`gymai-hud-glow-${preset}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Secondary torso/limb vector */}
        {g.extraJoint && (
          <>
            <line
              x1={g.extraJoint[0]}
              y1={g.extraJoint[1]}
              x2={g.p1[0]}
              y2={g.p1[1]}
              stroke="rgba(255, 255, 255, 0.42)"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
            <circle
              cx={g.extraJoint[0]}
              cy={g.extraJoint[1]}
              r="3.2"
              fill="#ffffff"
              fillOpacity="0.7"
            />
          </>
        )}

        {/* Primary joint vector lines */}
        <line
          x1={g.p1[0]}
          y1={g.p1[1]}
          x2={g.vertex[0]}
          y2={g.vertex[1]}
          stroke="rgba(255, 255, 255, 0.85)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1={g.vertex[0]}
          y1={g.vertex[1]}
          x2={g.p2[0]}
          y2={g.p2[1]}
          stroke="rgba(255, 255, 255, 0.85)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Endpoint joint nodes */}
        <circle cx={g.p1[0]} cy={g.p1[1]} r="4" fill="#09090b" stroke="#ffffff" strokeWidth="1.6" />
        <circle cx={g.p2[0]} cy={g.p2[1]} r="4" fill="#09090b" stroke="#ffffff" strokeWidth="1.6" />

        {/* Glowing Flame Orange Angle Arc */}
        <path
          d={g.arcPath}
          fill="none"
          stroke="#ff5a1f"
          strokeWidth="2.6"
          strokeLinecap="round"
          filter={`url(#gymai-hud-glow-${preset})`}
        />

        {/* Pulsing Target Reticle around Vertex */}
        <circle
          className="gymai-hud-reticle"
          cx={g.vertex[0]}
          cy={g.vertex[1]}
          r="13"
          fill="rgba(255, 90, 31, 0.14)"
          stroke="#ff5a1f"
          strokeWidth="1.4"
        />
        <circle
          cx={g.vertex[0]}
          cy={g.vertex[1]}
          r="4.5"
          fill="#ff5a1f"
          stroke="#ffffff"
          strokeWidth="1.4"
        />

        {/* Leader Line & Monospace Telemetry Coordinate Tag */}
        <polyline
          points={`${g.vertex[0] + 10},${g.vertex[1] - 8} ${g.leaderEnd[0] - 10},${g.leaderEnd[1]} ${g.leaderEnd[0]},${g.leaderEnd[1]}`}
          fill="none"
          stroke="rgba(255, 122, 61, 0.82)"
          strokeWidth="1.2"
        />

        <g transform={`translate(${g.tagPos[0]}, ${g.tagPos[1]})`}>
          <rect
            x="0"
            y="0"
            width={g.tagWidth}
            height="28"
            rx="6"
            fill="rgba(11, 12, 14, 0.86)"
            stroke="rgba(255, 90, 31, 0.56)"
            strokeWidth="1"
          />
          <text
            x={g.tagWidth / 2}
            y="18"
            textAnchor="middle"
            fill="#f4f4f5"
            fontSize={compact ? "10.5" : "11.5"}
            fontWeight="700"
            fontFamily="var(--font-sans)"
            letterSpacing="0.02em"
          >
            {g.tag}
          </text>
        </g>

        {/* Angle readout label near arc */}
        <text
          x={g.vertex[0] - 32}
          y={g.vertex[1] + 5}
          fill="#ff7a3d"
          fontSize={compact ? "11" : "12"}
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        >
          {g.angleText}
        </text>
      </svg>
    </div>
  );
}
