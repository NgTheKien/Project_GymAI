import { formatViKg, type StrengthExerciseId } from "../../modules/auth/StrengthCalculator";

export interface Big3SymmetryResult {
  squatScore: number;
  benchScore: number;
  deadliftScore: number;
  overallScore: number;
  weakest: "balanced" | StrengthExerciseId;
  insight: string;
}

const IDEAL_RATIO = {
  squat: 4,
  bench: 3,
  deadlift: 5,
} as const;

const BALANCE_THRESHOLD = 88;

function sanitizeLift(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Evaluates Big-3 powerlifting symmetry against the classic 4 : 3 : 5
 * (Squat : Bench Press : Deadlift) strength ratio.
 */
export function evaluateBig3Symmetry(
  squat1RM: number,
  bench1RM: number,
  deadlift1RM: number
): Big3SymmetryResult {
  const s = sanitizeLift(squat1RM);
  const b = sanitizeLift(bench1RM);
  const d = sanitizeLift(deadlift1RM);

  if (s === 0 && b === 0 && d === 0) {
    return {
      squatScore: 0,
      benchScore: 0,
      deadliftScore: 0,
      overallScore: 0,
      weakest: "balanced",
      insight: "Nhập mức tạ 3 bài tập để đánh giá độ cân đối sức mạnh.",
    };
  }

  const sUnit = s / IDEAL_RATIO.squat;
  const bUnit = b / IDEAL_RATIO.bench;
  const dUnit = d / IDEAL_RATIO.deadlift;
  const peak = Math.max(sUnit, bUnit, dUnit);

  const squatScore = Math.round(Math.min(100, Math.max(0, (sUnit / peak) * 100)));
  const benchScore = Math.round(Math.min(100, Math.max(0, (bUnit / peak) * 100)));
  const deadliftScore = Math.round(Math.min(100, Math.max(0, (dUnit / peak) * 100)));
  const overallScore = Math.round((squatScore + benchScore + deadliftScore) / 3);

  const minScore = Math.min(squatScore, benchScore, deadliftScore);

  if (minScore >= BALANCE_THRESHOLD) {
    return {
      squatScore,
      benchScore,
      deadliftScore,
      overallScore,
      weakest: "balanced",
      insight: "Cân đối tốt — tỷ lệ sức mạnh bám sát chuẩn 4 : 3 : 5.",
    };
  }

  if (benchScore === minScore) {
    return {
      squatScore,
      benchScore,
      deadliftScore,
      overallScore,
      weakest: "bench",
      insight: "Thân trên cần tăng thêm Bench Press để cân bằng với thân dưới.",
    };
  }

  if (squatScore === minScore) {
    return {
      squatScore,
      benchScore,
      deadliftScore,
      overallScore,
      weakest: "squat",
      insight: "Thân dưới cần ưu tiên Squat để cân bằng sức mạnh toàn thân.",
    };
  }

  return {
    squatScore,
    benchScore,
    deadliftScore,
    overallScore,
    weakest: "deadlift",
    insight: "Chuỗi cơ sau cần ưu tiên Deadlift để tối ưu tỷ lệ kéo – đẩy.",
  };
}

export interface Big3SymmetryRadarProps {
  squat1RM: number;
  bench1RM: number;
  deadlift1RM: number;
  activeExercise?: StrengthExerciseId;
}

const CX = 120;
const CY = 114;
const RADIUS = 64;

// Vertices: Top (Squat), Bottom-Right (Bench Press), Bottom-Left (Deadlift)
const ANGLES_DEG = {
  squat: -90,
  bench: 30,
  deadlift: 150,
} as const;

function polarPoint(angleDeg: number, ratio: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  const r = RADIUS * ratio;
  return [
    Math.round((CX + r * Math.cos(rad)) * 10) / 10,
    Math.round((CY + r * Math.sin(rad)) * 10) / 10,
  ];
}

function toPolygonPoints(ratios: [number, number, number]): string {
  const [sR, bR, dR] = ratios;
  const p1 = polarPoint(ANGLES_DEG.squat, sR);
  const p2 = polarPoint(ANGLES_DEG.bench, bR);
  const p3 = polarPoint(ANGLES_DEG.deadlift, dR);
  return `${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`;
}

export function Big3SymmetryRadar({
  squat1RM,
  bench1RM,
  deadlift1RM,
  activeExercise,
}: Big3SymmetryRadarProps) {
  const result = evaluateBig3Symmetry(squat1RM, bench1RM, deadlift1RM);

  const sRatio = Math.max(0.12, result.squatScore / 100);
  const bRatio = Math.max(0.12, result.benchScore / 100);
  const dRatio = Math.max(0.12, result.deadliftScore / 100);

  const squatPt = polarPoint(ANGLES_DEG.squat, sRatio);
  const benchPt = polarPoint(ANGLES_DEG.bench, bRatio);
  const deadliftPt = polarPoint(ANGLES_DEG.deadlift, dRatio);

  const outerSquat = polarPoint(ANGLES_DEG.squat, 1);
  const outerBench = polarPoint(ANGLES_DEG.bench, 1);
  const outerDeadlift = polarPoint(ANGLES_DEG.deadlift, 1);

  return (
    <div className="gymai-radar" aria-label="Biểu đồ cân đối sức mạnh Big-3">
      <div className="gymai-radar__head">
        <div>
          <div className="gymai-radar__eyebrow">Cân đối Big-3 · Chuẩn 4:3:5</div>
          <div className="gymai-radar__score tabular-nums">
            Điểm cân bằng: <strong>{result.overallScore}/100</strong>
          </div>
        </div>
        <div className="gymai-radar__legend" aria-hidden="true">
          <span className="gymai-radar__legend-item">
            <span className="gymai-radar__swatch gymai-radar__swatch--ideal" />
            Chuẩn
          </span>
          <span className="gymai-radar__legend-item">
            <span className="gymai-radar__swatch gymai-radar__swatch--user" />
            Của bạn
          </span>
        </div>
      </div>

      <svg
        className="gymai-radar__svg"
        viewBox="0 0 240 210"
        role="img"
        aria-label={`Biểu đồ cân đối Big-3: Squat ${result.squatScore}%, Bench Press ${result.benchScore}%, Deadlift ${result.deadliftScore}%`}
      >
        {/* Subtle concentric reference rings */}
        <polygon className="gymai-radar__ring" points={toPolygonPoints([0.35, 0.35, 0.35])} />
        <polygon className="gymai-radar__ring" points={toPolygonPoints([0.68, 0.68, 0.68])} />

        {/* Radial axis spokes */}
        <line className="gymai-radar__axis" x1={CX} y1={CY} x2={outerSquat[0]} y2={outerSquat[1]} />
        <line className="gymai-radar__axis" x1={CX} y1={CY} x2={outerBench[0]} y2={outerBench[1]} />
        <line
          className="gymai-radar__axis"
          x1={CX}
          y1={CY}
          x2={outerDeadlift[0]}
          y2={outerDeadlift[1]}
        />

        {/* Ideal 4:3:5 dashed reference polygon */}
        <polygon
          className="gymai-radar__ideal"
          points={toPolygonPoints([1, 1, 1])}
        />

        {/* User Flame Orange translucent polygon */}
        <polygon
          className="gymai-radar__user"
          points={toPolygonPoints([sRatio, bRatio, dRatio])}
        />

        {/* Vertex dots */}
        <circle className="gymai-radar__dot" cx={squatPt[0]} cy={squatPt[1]} r={3.5} />
        <circle className="gymai-radar__dot" cx={benchPt[0]} cy={benchPt[1]} r={3.5} />
        <circle className="gymai-radar__dot" cx={deadliftPt[0]} cy={deadliftPt[1]} r={3.5} />

        {/* Vertex labels (tabular-nums) */}
        <g className={activeExercise === "squat" ? "gymai-radar__label--active" : ""}>
          <text className="gymai-radar__label" x={CX} y={24} textAnchor="middle">
            Squat
          </text>
          <text className="gymai-radar__val tabular-nums" x={CX} y={38} textAnchor="middle">
            {formatViKg(squat1RM)}
          </text>
        </g>

        <g className={activeExercise === "bench" ? "gymai-radar__label--active" : ""}>
          <text className="gymai-radar__label" x={198} y={168} textAnchor="middle">
            Bench Press
          </text>
          <text className="gymai-radar__val tabular-nums" x={198} y={182} textAnchor="middle">
            {formatViKg(bench1RM)}
          </text>
        </g>

        <g className={activeExercise === "deadlift" ? "gymai-radar__label--active" : ""}>
          <text className="gymai-radar__label" x={42} y={168} textAnchor="middle">
            Deadlift
          </text>
          <text className="gymai-radar__val tabular-nums" x={42} y={182} textAnchor="middle">
            {formatViKg(deadlift1RM)}
          </text>
        </g>
      </svg>

      <div
        className={`gymai-radar__insight ${
          result.weakest === "balanced"
            ? "gymai-radar__insight--good"
            : "gymai-radar__insight--focus"
        }`}
      >
        {result.insight}
      </div>
    </div>
  );
}
