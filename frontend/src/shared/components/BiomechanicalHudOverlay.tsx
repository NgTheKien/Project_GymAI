export type HudExercisePreset = "squat" | "bench" | "deadlift";

export interface BiomechanicalHudOverlayProps {
  preset: HudExercisePreset;
  compact?: boolean;
}

interface HudJointGeometry {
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

const HUD_PRESETS: Record<HudExercisePreset, HudJointGeometry> = {
  squat: {
    tag: "KNEE · 88°",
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
  bench: {
    tag: "ELBOW · 78°",
    angleText: "78°",
    p1: [148, 184],
    vertex: [212, 224],
    p2: [236, 146],
    arcPath: "M 189 210 A 28 28 0 0 1 221 197",
    leaderEnd: [268, 250],
    tagPos: [268, 234],
    tagWidth: 112,
    extraJoint: [122, 206],
  },
  deadlift: {
    tag: "LUMBAR · 18°",
    angleText: "18°",
    p1: [132, 166],
    vertex: [206, 208],
    p2: [256, 294],
    arcPath: "M 182 194 A 28 28 0 0 0 220 232",
    leaderEnd: [262, 164],
    tagPos: [262, 148],
    tagWidth: 118,
    extraJoint: [242, 356],
  },
};

export function BiomechanicalHudOverlay({
  preset,
  compact = false,
}: BiomechanicalHudOverlayProps) {
  const g = HUD_PRESETS[preset];

  return (
    <div
      className={`gymai-hud-overlay ${compact ? "gymai-hud-overlay--compact" : ""}`}
      data-hud-preset={preset}
      aria-hidden="true"
    >
      {/* Flame Orange Laser Scan Sweep */}
      <div className="gymai-hud-scan" />

      {/* 4 Corner Viewfinder Brackets */}
      <span className="gymai-hud-corner gymai-hud-corner--tl" />
      <span className="gymai-hud-corner gymai-hud-corner--tr" />
      <span className="gymai-hud-corner gymai-hud-corner--bl" />
      <span className="gymai-hud-corner gymai-hud-corner--br" />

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
            fill="rgba(9, 9, 11, 0.86)"
            stroke="rgba(255, 90, 31, 0.62)"
            strokeWidth="1"
          />
          <text
            x={g.tagWidth / 2}
            y="18"
            textAnchor="middle"
            fill="#ffffff"
            fontSize={compact ? "10.5" : "11.5"}
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            letterSpacing="0.06em"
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
