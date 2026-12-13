import { useEffect, useRef } from "react";
import type {
  PostureFinding,
  PostureKeypoint,
  PostureViewType,
} from "../../modules/posture/postureApi";

export interface PoseOverlayProps {
  imageUrl: string;
  keypoints: PostureKeypoint[];
  viewType: PostureViewType;
  findings?: PostureFinding[];
}

// Biomechanical skeleton connections using MediaPipe 33 landmark indices
const SKELETON_CONNECTIONS: ReadonlyArray<[number, number]> = [
  // Head & neck reference
  [0, 7],
  [0, 8],
  // Torso
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  // Left arm
  [11, 13],
  [13, 15],
  [15, 19],
  // Right arm
  [12, 14],
  [14, 16],
  [16, 20],
  // Left leg
  [23, 25],
  [25, 27],
  [27, 29],
  [27, 31],
  // Right leg
  [24, 26],
  [26, 28],
  [28, 30],
  [28, 32],
];

const CORE_HIGHLIGHT_INDICES = new Set([
  0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28,
]);

function drawPostureScene(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  keypoints: PostureKeypoint[],
  findings: PostureFinding[]
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const naturalW = img.naturalWidth || 720;
  const naturalH = img.naturalHeight || 960;
  const maxWidth = 720;
  const scale = Math.min(1, maxWidth / naturalW);
  const width = Math.round(naturalW * scale);
  const height = Math.round(naturalH * scale);

  canvas.width = width;
  canvas.height = height;

  // 1. Draw local image preview
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Subtle dark scrim so Flame Orange skeleton pops cleanly
  ctx.fillStyle = "rgba(11, 11, 13, 0.24)";
  ctx.fillRect(0, 0, width, height);

  const byIndex = new Map<number, PostureKeypoint>();
  for (const kp of keypoints) {
    byIndex.set(kp.index, kp);
  }

  const toPx = (kp: PostureKeypoint) => ({
    x: kp.x * width,
    y: kp.y * height,
  });

  // 2. Vertical posture plumb line (mid-ankle or mid-hip reference)
  const leftAnkle = byIndex.get(27);
  const rightAnkle = byIndex.get(28);
  const leftHip = byIndex.get(23);
  const rightHip = byIndex.get(24);
  const plumbAnchorX =
    leftAnkle && rightAnkle
      ? ((leftAnkle.x + rightAnkle.x) / 2) * width
      : leftHip && rightHip
        ? ((leftHip.x + rightHip.x) / 2) * width
        : width / 2;

  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 1.6;
  ctx.moveTo(plumbAnchorX, height * 0.06);
  ctx.lineTo(plumbAnchorX, height * 0.95);
  ctx.stroke();
  ctx.restore();

  // 3. Biomechanical skeleton lines (Flame Orange glow + crisp core)
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const [startIdx, endIdx] of SKELETON_CONNECTIONS) {
    const a = byIndex.get(startIdx);
    const b = byIndex.get(endIdx);
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.2 || (b.visibility ?? 1) < 0.2) continue;

    const p1 = toPx(a);
    const p2 = toPx(b);

    // Outer Flame Orange glow
    ctx.beginPath();
    ctx.strokeStyle = "rgba(255, 90, 31, 0.45)";
    ctx.lineWidth = 6.5;
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Inner crisp line
    ctx.beginPath();
    ctx.strokeStyle = "#FF5A1F";
    ctx.lineWidth = 2.6;
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Detected error highlight rings (Flame Orange halo)
  const findingCodes = new Set(findings.map((f) => f.code));
  const drawErrorRing = (cx: number, cy: number, radius: number, label: string) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 90, 31, 0.16)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#FF5A1F";
    ctx.shadowColor = "rgba(255, 90, 31, 0.85)";
    ctx.shadowBlur = 14;
    ctx.stroke();

    // Outer dashed ring
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(255, 190, 140, 0.85)";
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.setLineDash([]);

    // Compact label pill
    ctx.font = "600 12px 'Be Vietnam Pro', system-ui, sans-serif";
    const textW = ctx.measureText(label).width;
    const pillW = textW + 16;
    const pillH = 24;
    const pillX = Math.min(Math.max(10, cx - pillW / 2), width - pillW - 10);
    const pillY = Math.max(10, cy - radius - 34);

    ctx.fillStyle = "rgba(11, 11, 13, 0.88)";
    ctx.strokeStyle = "#FF5A1F";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    ctx.restore();
  };

  if (findingCodes.has("FORWARD_HEAD")) {
    const ear = byIndex.get(7) ?? byIndex.get(8) ?? byIndex.get(0);
    if (ear) {
      const p = toPx(ear);
      drawErrorRing(p.x, p.y, Math.max(24, width * 0.055), "Đầu chúi trước");
    }
  }

  if (findingCodes.has("ROUNDED_SHOULDER")) {
    const ls = byIndex.get(11);
    const rs = byIndex.get(12);
    if (ls || rs) {
      const cx = ls && rs ? ((ls.x + rs.x) / 2) * width : (ls ?? rs)!.x * width;
      const cy = ls && rs ? ((ls.y + rs.y) / 2) * height : (ls ?? rs)!.y * height;
      drawErrorRing(cx, cy, Math.max(26, width * 0.06), "Vai cuộn trước");
    }
  }

  if (findingCodes.has("UNEVEN_SHOULDER")) {
    const ls = byIndex.get(11);
    const rs = byIndex.get(12);
    if (ls && rs) {
      const pL = toPx(ls);
      const pR = toPx(rs);
      // Horizontal level reference line across shoulders
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#FBBF24";
      ctx.lineWidth = 1.8;
      ctx.moveTo(Math.min(pL.x, pR.x) - 18, (pL.y + pR.y) / 2);
      ctx.lineTo(Math.max(pL.x, pR.x) + 18, (pL.y + pR.y) / 2);
      ctx.stroke();
      ctx.restore();

      const lower = pL.y > pR.y ? pL : pR;
      drawErrorRing(lower.x, lower.y, Math.max(22, width * 0.05), "Lệch vai");
    }
  }

  // 5. Keypoint dots (Flame Orange ring + crisp white center)
  ctx.save();
  for (const kp of keypoints) {
    if ((kp.visibility ?? 1) < 0.25) continue;
    const p = toPx(kp);
    const isCore = CORE_HIGHLIGHT_INDICES.has(kp.index);
    const r = isCore ? 4.8 : 2.8;

    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 90, 31, 0.35)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isCore ? "#FF5A1F" : "rgba(255, 122, 61, 0.85)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, isCore ? 2.1 : 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  }
  ctx.restore();
}

export function PoseOverlay({
  imageUrl,
  keypoints,
  viewType,
  findings = [],
}: PoseOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      drawPostureScene(canvasRef.current, img, keypoints, findings);
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl, keypoints, findings]);

  return (
    <div className="gymai-pose-overlay">
      <div className="gymai-pose-overlay__hud">
        <span className="gymai-readiness-pill gymai-readiness-pill--ready">
          <span className="gymai-readiness-pill__dot" aria-hidden="true" />
          <span>Đủ {keypoints.length} khớp · Đã phủ khung xương</span>
        </span>
        <span className="gymai-camera-guide__angle-badge">
          {viewType === "FRONT" ? "Góc nhìn trước" : "Góc nhìn nghiêng"}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="gymai-pose-overlay__canvas"
        aria-label="Khung xương phân tích tư thế trên ảnh cục bộ"
      />
    </div>
  );
}
