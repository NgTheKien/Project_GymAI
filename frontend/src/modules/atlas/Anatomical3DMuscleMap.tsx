import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  countExercisesForMuscle,
  getMuscleGroupMeta,
  type MuscleGroupId,
} from "./trainingAtlasData";

interface MuscleNode3D {
  muscleId: MuscleGroupId;
  label: string;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
}

const MUSCLE_NODES_3D: MuscleNode3D[] = [
  { muscleId: "NECK", label: "Cổ", x: 0, y: -128, z: 4, rx: 14, ry: 12 },
  { muscleId: "CHEST", label: "Ngực", x: -24, y: -88, z: 22, rx: 22, ry: 18 },
  { muscleId: "CHEST", label: "Ngực", x: 24, y: -88, z: 22, rx: 22, ry: 18 },
  { muscleId: "SHOULDERS", label: "Vai", x: -54, y: -92, z: 6, rx: 16, ry: 16 },
  { muscleId: "SHOULDERS", label: "Vai", x: 54, y: -92, z: 6, rx: 16, ry: 16 },
  { muscleId: "BICEPS", label: "Tay trước", x: -64, y: -56, z: 12, rx: 11, ry: 20 },
  { muscleId: "BICEPS", label: "Tay trước", x: 64, y: -56, z: 12, rx: 11, ry: 20 },
  { muscleId: "TRICEPS", label: "Tay sau", x: -66, y: -56, z: -12, rx: 11, ry: 20 },
  { muscleId: "TRICEPS", label: "Tay sau", x: 66, y: -56, z: -12, rx: 11, ry: 20 },
  { muscleId: "FOREARMS", label: "Cẳng tay", x: -72, y: -14, z: 6, rx: 9, ry: 22 },
  { muscleId: "FOREARMS", label: "Cẳng tay", x: 72, y: -14, z: 6, rx: 9, ry: 22 },
  { muscleId: "HANDS", label: "Bàn tay", x: -76, y: 20, z: 8, rx: 8, ry: 10 },
  { muscleId: "HANDS", label: "Bàn tay", x: 76, y: 20, z: 8, rx: 8, ry: 10 },
  { muscleId: "ABS", label: "Bụng", x: 0, y: -42, z: 20, rx: 18, ry: 30 },
  { muscleId: "OBLIQUES", label: "Liên sườn", x: -28, y: -42, z: 12, rx: 12, ry: 26 },
  { muscleId: "OBLIQUES", label: "Liên sườn", x: 28, y: -42, z: 12, rx: 12, ry: 26 },
  { muscleId: "TRAPS", label: "Cơ thang", x: 0, y: -106, z: -18, rx: 28, ry: 16 },
  { muscleId: "UPPER_BACK", label: "Lưng trên", x: 0, y: -76, z: -22, rx: 26, ry: 18 },
  { muscleId: "LATS", label: "Xô", x: -34, y: -58, z: -16, rx: 15, ry: 24 },
  { muscleId: "LATS", label: "Xô", x: 34, y: -58, z: -16, rx: 15, ry: 24 },
  { muscleId: "LOWER_BACK", label: "Lưng dưới", x: 0, y: -32, z: -20, rx: 20, ry: 20 },
  { muscleId: "GLUTES", label: "Mông", x: -22, y: 8, z: -22, rx: 20, ry: 20 },
  { muscleId: "GLUTES", label: "Mông", x: 22, y: 8, z: -22, rx: 20, ry: 20 },
  { muscleId: "HIP_FLEXORS", label: "Gập hông", x: -24, y: 2, z: 18, rx: 14, ry: 12 },
  { muscleId: "HIP_FLEXORS", label: "Gập hông", x: 24, y: 2, z: 18, rx: 14, ry: 12 },
  { muscleId: "QUADS", label: "Đùi trước", x: -26, y: 52, z: 18, rx: 16, ry: 34 },
  { muscleId: "QUADS", label: "Đùi trước", x: 26, y: 52, z: 18, rx: 16, ry: 34 },
  { muscleId: "HAMSTRINGS", label: "Đùi sau", x: -26, y: 54, z: -18, rx: 15, ry: 32 },
  { muscleId: "HAMSTRINGS", label: "Đùi sau", x: 26, y: 54, z: -18, rx: 15, ry: 32 },
  { muscleId: "ADDUCTORS", label: "Đùi trong", x: -12, y: 48, z: 6, rx: 10, ry: 28 },
  { muscleId: "ADDUCTORS", label: "Đùi trong", x: 12, y: 48, z: 6, rx: 10, ry: 28 },
  { muscleId: "ABDUCTORS", label: "Hông ngoài", x: -42, y: 12, z: 0, rx: 10, ry: 16 },
  { muscleId: "ABDUCTORS", label: "Hông ngoài", x: 42, y: 12, z: 0, rx: 10, ry: 16 },
  { muscleId: "IT_BAND", label: "Dải chậu chày", x: -42, y: 54, z: 0, rx: 8, ry: 30 },
  { muscleId: "IT_BAND", label: "Dải chậu chày", x: 42, y: 54, z: 0, rx: 8, ry: 30 },
  { muscleId: "CALVES", label: "Bắp chân", x: -26, y: 118, z: -12, rx: 12, ry: 26 },
  { muscleId: "CALVES", label: "Bắp chân", x: 26, y: 118, z: -12, rx: 12, ry: 26 },
  { muscleId: "FEET", label: "Bàn chân", x: -26, y: 154, z: 8, rx: 12, ry: 9 },
  { muscleId: "FEET", label: "Bàn chân", x: 26, y: 154, z: 8, rx: 12, ry: 9 },
];

export interface Anatomical3DMuscleMapProps {
  selectedMuscle: MuscleGroupId | null;
  onSelectMuscle: (id: MuscleGroupId) => void;
}

export function Anatomical3DMuscleMap({
  selectedMuscle,
  onSelectMuscle,
}: Anatomical3DMuscleMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yawDeg, setYawDeg] = useState<number>(22);
  const [pitchDeg, setPitchDeg] = useState<number>(6);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroupId | null>(null);

  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const projectedHitsRef = useRef<Array<{ muscleId: MuscleGroupId; sx: number; sy: number; r: number; z: number }>>([]);

  useEffect(() => {
    if (!autoSpin) return;
    const id = window.setInterval(() => {
      if (!draggingRef.current.active) {
        setYawDeg((prev) => (prev + 1.2) % 360);
      }
    }, 32);
    return () => window.clearInterval(id);
  }, [autoSpin]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosX = Math.cos(pitch);
    const sinX = Math.sin(pitch);
    const fov = 420;

    const project = (x: number, y: number, z: number) => {
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;
      const ry = y * cosX - rz1 * sinX;
      const rz = y * sinX + rz1 * cosX;
      const scale = fov / (fov + rz);
      return {
        sx: W / 2 + rx * scale,
        sy: H / 2 - 8 + ry * scale,
        z: rz,
        scale,
      };
    };

    ctx.save();
    ctx.beginPath();
    for (let a = 0; a <= 360; a += 10) {
      const rad = (a * Math.PI) / 180;
      const p = project(Math.cos(rad) * 95, 168, Math.sin(rad) * 95);
      if (a === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = "rgba(255, 90, 31, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    const head = project(0, -158, 0);
    ctx.beginPath();
    ctx.arc(head.sx, head.sy, 22 * head.scale, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(161, 161, 170, 0.28)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();

    const projected = MUSCLE_NODES_3D.map((node) => {
      const p = project(node.x, node.y, node.z);
      return { node, ...p };
    }).sort((a, b) => b.z - a.z);

    projectedHitsRef.current = projected.map((item) => ({
      muscleId: item.node.muscleId,
      sx: item.sx,
      sy: item.sy,
      r: Math.max(item.node.rx, item.node.ry) * item.scale,
      z: item.z,
    }));

    for (const item of projected) {
      const { node, sx, sy, scale, z } = item;
      const isSelected = selectedMuscle === node.muscleId;
      const isHovered = hoveredMuscle === node.muscleId;
      const isFrontFacing = z < 12;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.ellipse(0, 0, node.rx * scale, node.ry * scale, 0, 0, Math.PI * 2);

      const grad = ctx.createRadialGradient(-4 * scale, -6 * scale, 2, 0, 0, Math.max(node.rx, node.ry) * scale);
      if (isSelected) {
        grad.addColorStop(0, "#ff9c6b");
        grad.addColorStop(1, "#e0430d");
      } else if (isHovered) {
        grad.addColorStop(0, "rgba(255, 138, 91, 0.92)");
        grad.addColorStop(1, "rgba(255, 90, 31, 0.55)");
      } else if (isFrontFacing) {
        grad.addColorStop(0, "rgba(255, 90, 31, 0.34)");
        grad.addColorStop(1, "rgba(39, 43, 52, 0.78)");
      } else {
        grad.addColorStop(0, "rgba(113, 113, 122, 0.25)");
        grad.addColorStop(1, "rgba(24, 26, 32, 0.65)");
      }

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = isSelected || isHovered ? "#ffffff" : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = isSelected || isHovered ? 1.8 : 1;
      ctx.stroke();
      ctx.restore();
    }
  }, [yawDeg, pitchDeg, selectedMuscle, hoveredMuscle]);

  const findHitMuscle = (clientX: number, clientY: number): MuscleGroupId | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    const frontToBack = [...projectedHitsRef.current].sort((a, b) => a.z - b.z);
    for (const hit of frontToBack) {
      const dist = Math.hypot(x - hit.sx, y - hit.sy);
      if (dist <= hit.r) {
        return hit.muscleId;
      }
    }
    return null;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    setAutoSpin(false);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current.active) {
      const dx = e.clientX - draggingRef.current.lastX;
      const dy = e.clientY - draggingRef.current.lastY;
      draggingRef.current.lastX = e.clientX;
      draggingRef.current.lastY = e.clientY;
      setYawDeg((prev) => (prev + dx * 0.7 + 360) % 360);
      setPitchDeg((prev) => Math.max(-28, Math.min(28, prev + dy * 0.35)));
      return;
    }
    setHoveredMuscle(findHitMuscle(e.clientX, e.clientY));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const wasDragging = draggingRef.current.active;
    draggingRef.current.active = false;
    if (wasDragging) {
      const hit = findHitMuscle(e.clientX, e.clientY);
      if (hit) onSelectMuscle(hit);
    }
  };

  const activeId = hoveredMuscle ?? selectedMuscle;
  const activeMeta = activeId ? getMuscleGroupMeta(activeId) : null;

  return (
    <div
      className="gymai-card"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        padding: 20,
      }}
    >
      <div
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.07em",
            color: "var(--brand-orange)",
          }}
        >
          Mô hình giải phẫu 3D · 22 nhóm cơ
        </span>
        <button
          type="button"
          className="gymai-studio-dock__play"
          onClick={() => setAutoSpin((prev) => !prev)}
        >
          {autoSpin ? "⏸ Dừng xoay" : "↻ Tự xoay 3D"}
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={300}
        height={380}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          draggingRef.current.active = false;
          setHoveredMuscle(null);
        }}
        style={{
          width: "100%",
          maxWidth: 280,
          height: "auto",
          borderRadius: 14,
          background: "radial-gradient(circle at 50% 42%, rgba(255, 90, 31, 0.14), #0b0c0e 74%)",
          border: "1px solid var(--border-subtle)",
          cursor: "grab",
          touchAction: "none",
        }}
      />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
        {[
          { label: "Trước 0°", yaw: 0 },
          { label: "Chéo 45°", yaw: 45 },
          { label: "Nghiêng 90°", yaw: 90 },
          { label: "Sau 180°", yaw: 180 },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="gymai-voice-box__pill"
            onClick={() => {
              setAutoSpin(false);
              setYawDeg(preset.yaw);
              setPitchDeg(4);
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div
        style={{
          width: "100%",
          padding: "10px 14px",
          borderRadius: 10,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          textAlign: "center",
          fontSize: 13,
        }}
      >
        {activeMeta ? (
          <span>
            <strong style={{ color: "var(--brand-orange-light)" }}>{activeMeta.name}</strong> (
            {activeMeta.englishName}) ·{" "}
            <strong className="tabular-nums">
              {countExercisesForMuscle(activeMeta.id)} bài tập
            </strong>
          </span>
        ) : (
          <span style={{ color: "var(--text-secondary)" }}>
            Kéo chuột để xoay mô hình 3D 360° hoặc bấm vào vùng cơ để lọc bài tập.
          </span>
        )}
      </div>
    </div>
  );
}
