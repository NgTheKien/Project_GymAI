import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ExerciseType,
  FrameKeypoints,
  Keypoint,
  RepResultItem,
} from "../../modules/video/videoApi";
import type { CameraPresetId } from "./GymLab3D";
import type { StudioExercise } from "./gymLab3dKinematics";
import { useLocale } from "../i18n/LocaleContext";
import { SegmentedMeter } from "../ui/MotionPrimitives";

const GymLab3D = lazy(() => import("./GymLab3D"));

function toStudioExercise(ex: ExerciseType): StudioExercise {
  if (ex === "BENCH_PRESS") return "bench";
  if (ex === "DEADLIFT") return "deadlift";
  return "squat";
}

export interface SkeletonReplayProps {
  frames: FrameKeypoints[];
  fps?: number;
  exercise: ExerciseType;
  activeFrame?: number;
  onFrameChange?: (frameIndex: number) => void;
  selectedRep?: RepResultItem | null;
  /** Controlled playback state when synced with an external <video> element */
  externalPlaying?: boolean;
  onTogglePlay?: () => void;
  defaultViewMode?: "2d" | "3d";
}

const SKELETON_CONNECTIONS: ReadonlyArray<[number, number]> = [
  [0, 7],
  [0, 8],
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [15, 19],
  [12, 14],
  [14, 16],
  [16, 20],
  [23, 25],
  [25, 27],
  [27, 29],
  [27, 31],
  [24, 26],
  [26, 28],
  [28, 30],
  [28, 32],
];

const CORE_JOINTS = new Set([
  0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28,
]);

const EXERCISE_LABEL: Record<ExerciseType, string> = {
  SQUAT: "Squat",
  BENCH_PRESS: "Bench Press",
  DEADLIFT: "Deadlift",
};

function calcAngleDeg(a?: Keypoint, b?: Keypoint, c?: Keypoint): number | null {
  if (!a || !b || !c) return null;
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-5 || mag2 < 1e-5) return null;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Math.round((Math.acos(cos) * 180) / Math.PI);
}

function calcTorsoLeanDeg(
  ls?: Keypoint,
  rs?: Keypoint,
  lh?: Keypoint,
  rh?: Keypoint
): number | null {
  if (!ls || !rs || !lh || !rh) return null;
  const sx = (ls.x + rs.x) / 2;
  const sy = (ls.y + rs.y) / 2;
  const hx = (lh.x + rh.x) / 2;
  const hy = (lh.y + rh.y) / 2;
  const dx = sx - hx;
  const dy = hy - sy; // upward vertical
  if (Math.hypot(dx, dy) < 1e-5) return null;
  const rad = Math.atan2(Math.abs(dx), Math.max(1e-5, Math.abs(dy)));
  return Math.round((rad * 180) / Math.PI);
}

interface LiveJointMetrics {
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
}

function computeLiveMetrics(
  frame: FrameKeypoints | undefined,
  exercise: ExerciseType,
  t: (vi: string, en: string) => string
): LiveJointMetrics {
  if (!frame || frame.keypoints.length === 0) {
    return {
      primaryLabel: t("Góc khớp", "Joint angle"),
      primaryValue: "—",
      secondaryLabel: t("Trục thân", "Torso axis"),
      secondaryValue: "—",
    };
  }

  const byIndex = new Map<number, Keypoint>();
  for (const kp of frame.keypoints) {
    byIndex.set(kp.index, kp);
  }

  if (exercise === "BENCH_PRESS") {
    const leftElbow = calcAngleDeg(
      byIndex.get(11),
      byIndex.get(13),
      byIndex.get(15)
    );
    const rightElbow = calcAngleDeg(
      byIndex.get(12),
      byIndex.get(14),
      byIndex.get(16)
    );
    return {
      primaryLabel: t("Khuỷu trái", "Left elbow"),
      primaryValue: leftElbow !== null ? `${leftElbow}°` : "—",
      secondaryLabel: t("Khuỷu phải", "Right elbow"),
      secondaryValue: rightElbow !== null ? `${rightElbow}°` : "—",
    };
  }

  const kneeAngle = calcAngleDeg(
    byIndex.get(23),
    byIndex.get(25),
    byIndex.get(27)
  );
  const hipAngle = calcAngleDeg(
    byIndex.get(11),
    byIndex.get(23),
    byIndex.get(25)
  );
  const torsoLean = calcTorsoLeanDeg(
    byIndex.get(11),
    byIndex.get(12),
    byIndex.get(23),
    byIndex.get(24)
  );

  if (exercise === "DEADLIFT") {
    return {
      primaryLabel: t("Góc hông", "Hip angle"),
      primaryValue: hipAngle !== null ? `${hipAngle}°` : "—",
      secondaryLabel: t("Nghiêng thân", "Torso lean"),
      secondaryValue: torsoLean !== null ? `${torsoLean}°` : "—",
    };
  }

  return {
    primaryLabel: t("Góc gối", "Knee angle"),
    primaryValue: kneeAngle !== null ? `${kneeAngle}°` : "—",
    secondaryLabel: t("Góc hông", "Hip angle"),
    secondaryValue: hipAngle !== null ? `${hipAngle}°` : "—",
  };
}

function drawFaultPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  canvasWidth: number
) {
  ctx.save();
  ctx.font = "600 12px 'Inter', system-ui, sans-serif";
  const textW = ctx.measureText(text).width;
  const pillW = textW + 16;
  const pillH = 24;
  const pillX = Math.min(Math.max(12, x - pillW / 2), canvasWidth - pillW - 12);
  const pillY = Math.max(12, y);

  ctx.fillStyle = "rgba(10, 10, 10, 0.92)";
  ctx.strokeStyle = "#F87171";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
  ctx.restore();
}

function drawGlowRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(248, 113, 113, 0.18)";
  ctx.fill();
  ctx.strokeStyle = "#F87171";
  ctx.lineWidth = 2.4;
  ctx.shadowColor = "rgba(248, 113, 113, 0.65)";
  ctx.shadowBlur = 12;
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
  ctx.strokeStyle = "#0099FF";
  ctx.lineWidth = 1.4;
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.restore();
}

function drawSkeletonFrame(
  canvas: HTMLCanvasElement,
  frame: FrameKeypoints | undefined,
  selectedRep: RepResultItem | null | undefined,
  aiOverlay = true
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  // 1. Carbon Lab Void stage (#0A0A0A)
  ctx.fillStyle = "#0A0A0A";
  ctx.fillRect(0, 0, width, height);

  // Subtle biomechanical grid
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  const gridStep = 40;
  for (let x = gridStep; x < width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = gridStep; y < height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Floor reference & vertical center plumb line
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.beginPath();
  ctx.moveTo(24, height * 0.93);
  ctx.lineTo(width - 24, height * 0.93);
  ctx.stroke();

  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.beginPath();
  ctx.moveTo(width / 2, 20);
  ctx.lineTo(width / 2, height * 0.93);
  ctx.stroke();
  ctx.restore();

  if (!frame || frame.keypoints.length === 0) return;

  const byIndex = new Map<number, Keypoint>();
  for (const kp of frame.keypoints) {
    byIndex.set(kp.index, kp);
  }

  const padX = width * 0.08;
  const padY = height * 0.06;
  const drawW = width - padX * 2;
  const drawH = height - padY * 2;
  const toPx = (kp: Keypoint) => ({
    x: padX + kp.x * drawW,
    y: padY + kp.y * drawH,
  });

  const hasFault = Boolean(
    aiOverlay &&
      selectedRep &&
      (selectedRep.kneeValgus ||
        selectedRep.backRounding ||
        !selectedRep.depthOk ||
        selectedRep.asymmetry)
  );

  // 2. Base skeleton connections
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [aIdx, bIdx] of SKELETON_CONNECTIONS) {
    const a = byIndex.get(aIdx);
    const b = byIndex.get(bIdx);
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.2 || (b.visibility ?? 1) < 0.2) continue;

    const p1 = toPx(a);
    const p2 = toPx(b);

    // Soft outer halo
    ctx.beginPath();
    ctx.strokeStyle = hasFault
      ? "rgba(248, 113, 113, 0.22)"
      : "rgba(184, 242, 44, 0.22)";
    ctx.lineWidth = 6;
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Crisp bone line (#E5E5E5 / #B8F22C)
    ctx.beginPath();
    ctx.strokeStyle = hasFault ? "#E5E5E5" : "#B8F22C";
    ctx.lineWidth = 2.6;
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Fault joint highlights for selectedRep (hidden when AI overlay is off)
  if (aiOverlay && selectedRep) {
    const ls = byIndex.get(11);
    const rs = byIndex.get(12);
    const lh = byIndex.get(23);
    const rh = byIndex.get(24);
    const lk = byIndex.get(25);
    const rk = byIndex.get(26);

    if (selectedRep.kneeValgus && (lk || rk)) {
      if (lk) {
        const p = toPx(lk);
        drawGlowRing(ctx, p.x, p.y, 20);
      }
      if (rk) {
        const p = toPx(rk);
        drawGlowRing(ctx, p.x, p.y, 20);
      }
      const anchor = lk && rk
        ? { x: (toPx(lk).x + toPx(rk).x) / 2, y: Math.min(toPx(lk).y, toPx(rk).y) - 48 }
        : { x: toPx((lk ?? rk)!).x, y: toPx((lk ?? rk)!).y - 48 };
      drawFaultPill(ctx, anchor.x, anchor.y, "Chụm gối (Knee Valgus)", width);
    }

    if (selectedRep.backRounding && ls && rs && lh && rh) {
      const midShoulder = {
        x: (toPx(ls).x + toPx(rs).x) / 2,
        y: (toPx(ls).y + toPx(rs).y) / 2,
      };
      const midHip = {
        x: (toPx(lh).x + toPx(rh).x) / 2,
        y: (toPx(lh).y + toPx(rh).y) / 2,
      };
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "#F87171";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(248, 113, 113, 0.75)";
      ctx.shadowBlur = 14;
      ctx.moveTo(midShoulder.x, midShoulder.y);
      ctx.lineTo(midHip.x, midHip.y);
      ctx.stroke();
      ctx.restore();

      drawFaultPill(
        ctx,
        (midShoulder.x + midHip.x) / 2,
        Math.min(midShoulder.y, midHip.y) - 34,
        "Cong lưng (Back Rounding)",
        width
      );
    }

    if (!selectedRep.depthOk && lh && lk) {
      const pHip = toPx(lh);
      const pKnee = toPx(lk);
      // Highlight hip-knee depth arc & horizontal knee plane
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#FBBF24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pKnee.x - 44, pKnee.y);
      ctx.lineTo(pKnee.x + 44, pKnee.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const midY = (pHip.y + pKnee.y) / 2;
      ctx.beginPath();
      ctx.strokeStyle = "#FBBF24";
      ctx.lineWidth = 3;
      ctx.shadowColor = "rgba(251, 191, 36, 0.7)";
      ctx.shadowBlur = 10;
      ctx.arc(pKnee.x, pKnee.y, 28, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.restore();

      drawGlowRing(ctx, pHip.x, pHip.y, 16);
      drawFaultPill(ctx, pHip.x, midY - 46, "Chưa đủ sâu (Shallow Depth)", width);
    }

    if (selectedRep.asymmetry && ls && rs && lh && rh) {
      const pLs = toPx(ls);
      const pRs = toPx(rs);
      const pLh = toPx(lh);
      const pRh = toPx(rh);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.min(pLs.x, pRs.x) - 20, (pLs.y + pRs.y) / 2);
      ctx.lineTo(Math.max(pLs.x, pRs.x) + 20, (pLs.y + pRs.y) / 2);
      ctx.stroke();
      ctx.restore();

      drawGlowRing(ctx, pLs.x, pLs.y, 15);
      drawGlowRing(ctx, pRs.x, pRs.y, 15);
      drawGlowRing(ctx, pLh.x, pLh.y, 14);
      drawGlowRing(ctx, pRh.x, pRh.y, 14);
      drawFaultPill(
        ctx,
        (pLs.x + pRs.x) / 2,
        Math.min(pLs.y, pRs.y) - 42,
        "Lệch trục hai bên (Asymmetry)",
        width
      );
    }
  }

  // 4. Keypoint joint nodes
  ctx.save();
  for (const kp of frame.keypoints) {
    if ((kp.visibility ?? 1) < 0.25) continue;
    const p = toPx(kp);
    const isCore = CORE_JOINTS.has(kp.index);
    const r = isCore ? 4.8 : 2.6;

    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 2.2, 0, Math.PI * 2);
    ctx.fillStyle = hasFault
      ? "rgba(248, 113, 113, 0.3)"
      : "rgba(184, 242, 44, 0.28)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isCore ? (hasFault ? "#F87171" : "#B8F22C") : "#A1A1AA";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, isCore ? 2 : 1, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
  ctx.restore();
}

export function SkeletonReplay({
  frames,
  fps = 10,
  exercise,
  activeFrame,
  onFrameChange,
  selectedRep = null,
  externalPlaying,
  onTogglePlay,
  defaultViewMode = "2d",
}: SkeletonReplayProps) {
  const { t } = useLocale();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [internalFrame, setInternalFrame] = useState<number>(activeFrame ?? 0);
  const [internalPlaying, setInternalPlaying] = useState<boolean>(false);
  const playing = externalPlaying ?? internalPlaying;
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [aiOverlay, setAiOverlay] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<"2d" | "3d">(defaultViewMode);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>("threeQuarter");
  const [cameraPresetNonce, setCameraPresetNonce] = useState<number>(0);

  const handleWebGLFallback = useCallback(() => {
    setViewMode("2d");
  }, []);

  const totalFrames = frames.length;
  const maxIndex = Math.max(0, totalFrames - 1);
  const currentFrameIdx = Math.min(
    maxIndex,
    Math.max(0, activeFrame ?? internalFrame)
  );

  // Innovation #1: When user clicks a Rep in RepRhythmBar or Rep list,
  // immediately pause and jump straight to selectedRep.peakFrameIndex.
  useEffect(() => {
    if (!selectedRep || totalFrames === 0) return;
    const target = Math.min(maxIndex, Math.max(0, selectedRep.peakFrameIndex));
    setInternalPlaying(false);
    setInternalFrame(target);
    onFrameChange?.(target);
  }, [selectedRep?.repIndex, selectedRep?.peakFrameIndex, maxIndex, totalFrames]);

  // Sync controlled activeFrame changes
  useEffect(() => {
    if (activeFrame !== undefined) {
      setInternalFrame(Math.min(maxIndex, Math.max(0, activeFrame)));
    }
  }, [activeFrame, maxIndex]);

  // Playback timer (only runs when not driven externally by a <video> element)
  useEffect(() => {
    if (externalPlaying !== undefined || !internalPlaying || totalFrames <= 1) return;
    const intervalMs = Math.max(40, Math.round(1000 / (fps * speed)));
    const timer = window.setInterval(() => {
      setInternalFrame((prev) => {
        const next = (prev + 1) % totalFrames;
        onFrameChange?.(next);
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [externalPlaying, internalPlaying, fps, speed, totalFrames, onFrameChange]);

  const currentFrame = frames[currentFrameIdx];
  const [hudFrameIdx, setHudFrameIdx] = useState<number>(currentFrameIdx);
  const lastHudUpdateRef = useRef<number>(0);

  // Throttle HUD metric readout during playback (~250ms) so numbers stay readable; instant when paused/scrubbing.
  useEffect(() => {
    if (!playing) {
      lastHudUpdateRef.current = 0;
      setHudFrameIdx(currentFrameIdx);
      return;
    }
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - lastHudUpdateRef.current >= 250) {
      lastHudUpdateRef.current = now;
      setHudFrameIdx(currentFrameIdx);
    }
  }, [currentFrameIdx, playing]);

  const hudFrame = frames[Math.min(maxIndex, Math.max(0, hudFrameIdx))];

  // Redraw canvas whenever frame, selectedRep, or aiOverlay changes
  useEffect(() => {
    if (!canvasRef.current) return;
    drawSkeletonFrame(canvasRef.current, currentFrame, selectedRep, aiOverlay);
  }, [currentFrame, selectedRep, aiOverlay]);

  const metrics = useMemo(
    () => computeLiveMetrics(hudFrame, exercise, t),
    [hudFrame, exercise, t]
  );

  const primaryStatus = useMemo(() => {
    if (selectedRep && !selectedRep.depthOk) {
      return t("Chưa đủ sâu", "Shallow");
    }
    if (selectedRep && (selectedRep.kneeValgus || selectedRep.backRounding)) {
      return t("Cần chỉnh", "Needs fix");
    }
    return t("Đạt chuẩn", "Optimal");
  }, [selectedRep, t]);

  const secondaryStatus = useMemo(() => {
    if (selectedRep && selectedRep.asymmetry) {
      return t("Lệch trục", "Asymmetric");
    }
    return t("Ổn định", "Steady");
  }, [selectedRep, t]);

  const handleScrub = (nextIdx: number) => {
    setInternalPlaying(false);
    setInternalFrame(nextIdx);
    onFrameChange?.(nextIdx);
  };

  const currentSec = (currentFrameIdx / Math.max(1, fps))
    .toFixed(1)
    .replace(".", ",");
  const totalSec = (Math.max(0, totalFrames - 1) / Math.max(1, fps))
    .toFixed(1)
    .replace(".", ",");

  return (
    <div
      className="gymai-skeleton-replay"
      data-exercise={exercise}
      data-active-frame={currentFrameIdx}
    >
      <div className="gymai-skeleton-replay__stage">
        {/* Top HUD overlay */}
        <div className="gymai-skeleton-replay__hud-top">
          <span className="gymai-skeleton-replay__pill">
            <span className="gymai-skeleton-replay__dot" aria-hidden="true" />
            <span>
              SkeletonReplay 2D · {EXERCISE_LABEL[exercise]}
            </span>
          </span>

          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, pointerEvents: "auto" }}>
            {viewMode === "3d" &&
              (
                [
                  { id: "front", label: t("Chính diện", "Front") },
                  { id: "side", label: t("Nghiêng 90°", "Side 90°") },
                  { id: "threeQuarter", label: t("Góc 3/4", "3/4 View") },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    setCameraPreset(cam.id);
                    setCameraPresetNonce((n) => n + 1);
                  }}
                  style={{
                    minHeight: 26,
                    padding: "2px 8px",
                    borderRadius: 6,
                    border: `1px solid ${cameraPreset === cam.id ? "#B8F22C" : "rgba(255,255,255,0.16)"}`,
                    background: "rgba(18,18,18,0.88)",
                    color: cameraPreset === cam.id ? "#B8F22C" : "#E5E5E5",
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  {cam.label}
                </button>
              ))}
            <button
              type="button"
              role="switch"
              aria-checked={aiOverlay}
              onClick={() => setAiOverlay((v) => !v)}
              style={{
                minHeight: 26,
                padding: "2px 9px",
                borderRadius: 6,
                border: `1px solid ${aiOverlay ? "#B8F22C" : "rgba(255,255,255,0.2)"}`,
                background: aiOverlay ? "rgba(184,242,44,0.16)" : "rgba(18,18,18,0.88)",
                color: aiOverlay ? "#B8F22C" : "#A1A1AA",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {aiOverlay ? t("Phân tích AI: Bật", "AI Overlay: On") : t("Phân tích AI: Tắt", "AI Overlay: Off")}
            </button>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "2d" ? "3d" : "2d"))}
              style={{
                minHeight: 26,
                padding: "2px 9px",
                borderRadius: 6,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(18,18,18,0.88)",
                color: "#F5F5F4",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {viewMode === "3d" ? "2D Canvas" : "3D Studio"}
            </button>
            {selectedRep && (
              <span className="gymai-skeleton-replay__rep-tag tabular-nums">
                {t("Lần", "Rep")} {selectedRep.repIndex} · Frame {selectedRep.peakFrameIndex + 1}
              </span>
            )}
          </div>
        </div>

        {viewMode === "3d" ? (
          <div style={{ width: "100%", aspectRatio: "4 / 3", background: "#0A0A0A" }}>
            <Suspense
              fallback={
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#A1A1AA",
                    fontSize: 12,
                  }}
                >
                  {t("Đang nạp phòng Lab 3D…", "Loading 3D Lab…")}
                </div>
              }
            >
              <GymLab3D
                exercise={toStudioExercise(exercise)}
                repPhase={totalFrames > 1 ? (currentFrameIdx / (totalFrames - 1)) * 100 : 50}
                aiEnabled={aiOverlay}
                landmarks={currentFrame?.keypoints}
                faults={
                  selectedRep
                    ? {
                        kneeValgus: selectedRep.kneeValgus,
                        backRounding: selectedRep.backRounding,
                        shallowDepth: !selectedRep.depthOk,
                        asymmetry: selectedRep.asymmetry,
                      }
                    : undefined
                }
                cameraPreset={cameraPreset}
                cameraPresetNonce={cameraPresetNonce}
                onWebGLFallback={handleWebGLFallback}
              />
            </Suspense>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            width={560}
            height={420}
            className="gymai-skeleton-replay__canvas"
            aria-label={t(`Trình phát khung xương 2D bài ${EXERCISE_LABEL[exercise]}`, `2D skeleton player for ${EXERCISE_LABEL[exercise]}`)}
          />
        )}

        {/* Live Joint Angle HUD (hidden when AI Overlay is off) */}
        {aiOverlay && (
          <div
            className="gymai-skeleton-replay__angle-hud"
            aria-label={t("Chỉ số góc khớp trực tiếp", "Live joint angle metrics")}
          >
            <div className="gymai-skeleton-replay__angle-item">
              <span className="gymai-skeleton-replay__angle-label">
                {metrics.primaryLabel}
              </span>
              <span className="gymai-skeleton-replay__angle-val tabular-nums">
                {metrics.primaryValue}
              </span>
              <span style={{ fontSize: 11, color: "#A1A1AA" }}>
                {primaryStatus}
              </span>
            </div>
            <div className="gymai-skeleton-replay__angle-item">
              <span className="gymai-skeleton-replay__angle-label">
                {metrics.secondaryLabel}
              </span>
              <span className="gymai-skeleton-replay__angle-val tabular-nums">
                {metrics.secondaryValue}
              </span>
              <span style={{ fontSize: 11, color: "#A1A1AA" }}>
                {secondaryStatus}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Player Controls */}
      <div className="gymai-skeleton-replay__controls">
        <div className="gymai-skeleton-replay__control-row">
          <button
            type="button"
            className="gymai-skeleton-replay__play-btn"
            onClick={() => {
              if (onTogglePlay) {
                onTogglePlay();
              } else {
                setInternalPlaying((prev) => !prev);
              }
            }}
            disabled={totalFrames <= 1}
            aria-label={playing ? t("Tạm dừng khung xương", "Pause skeleton replay") : t("Phát khung xương", "Play skeleton replay")}
          >
            {playing ? t("Tạm dừng", "Pause") : t("Phát", "Play")}
          </button>

          <div
            className="gymai-skeleton-replay__speed"
            role="group"
            aria-label={t("Tốc độ phát khung xương", "Skeleton playback speed")}
          >
            <button
              type="button"
              className={`gymai-skeleton-replay__speed-btn ${
                speed === 0.5 ? "gymai-skeleton-replay__speed-btn--active" : ""
              }`}
              aria-pressed={speed === 0.5}
              onClick={() => setSpeed(0.5)}
            >
              0.5x
            </button>
            <button
              type="button"
              className={`gymai-skeleton-replay__speed-btn ${
                speed === 1 ? "gymai-skeleton-replay__speed-btn--active" : ""
              }`}
              aria-pressed={speed === 1}
              onClick={() => setSpeed(1)}
            >
              1x
            </button>
          </div>

          <span className="gymai-skeleton-replay__frame-meta tabular-nums">
            Frame {totalFrames > 0 ? currentFrameIdx + 1 : 0} / {totalFrames} ·{" "}
            {currentSec}s / {totalSec}s
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={maxIndex}
          value={currentFrameIdx}
          onChange={(e) => handleScrub(Number(e.target.value))}
          disabled={totalFrames <= 1}
          className="gymai-skeleton-replay__scrubber"
          aria-label={t("Thanh tua từng khung hình khung xương", "Skeleton frame scrubber")}
        />

        {aiOverlay && (
          <div style={{ paddingTop: 6 }}>
            <SegmentedMeter
              darkSurface
              label={`${t("Ngưỡng", "Threshold")} ${metrics.primaryLabel}`}
              valueText={`${metrics.primaryValue} · ${primaryStatus}`}
              percent={
                selectedRep && (selectedRep.kneeValgus || selectedRep.backRounding || !selectedRep.depthOk)
                  ? 84
                  : 34
              }
              zones={[
                { label: t("Đạt chuẩn", "Clean"), tone: "ok", widthPct: 48 },
                { label: t("Cảnh báo", "Warning"), tone: "warn", widthPct: 26 },
                { label: t("Lỗi kỹ thuật", "Form Fault"), tone: "fault", widthPct: 26 },
              ]}
            />
          </div>
        )}
      </div>
    </div>
  );
}
