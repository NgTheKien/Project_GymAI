import { useEffect, useId, useMemo } from "react";
import { Button } from "../../shared/components/Button";
import { formatViKg } from "./StrengthCalculator";

export interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  exerciseLabel: string;
  weightKg: number;
  reps: number;
  estimated1RM: number;
}

const SHARE_ZONES = [
  { label: "Sức mạnh", pctLabel: "85%", pct: 0.85 },
  { label: "Tăng cơ", pctLabel: "75%", pct: 0.75 },
  { label: "Kỹ thuật", pctLabel: "65%", pct: 0.65 },
];

function slugifyExercise(label: string): string {
  return (
    label
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "gymai"
  );
}

function formatViDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function ShareCardModal({
  open,
  onClose,
  exerciseLabel,
  weightKg,
  reps,
  estimated1RM,
}: ShareCardModalProps) {
  const titleId = useId();
  const dateText = useMemo(() => formatViDate(new Date()), []);

  const zones = useMemo(
    () =>
      SHARE_ZONES.map((zone) => ({
        ...zone,
        targetKg: Math.round(estimated1RM * zone.pct * 10) / 10,
      })),
    [estimated1RM]
  );

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleDownloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Dark Obsidian background gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, "#0b0c0e");
    bg.addColorStop(0.55, "#111317");
    bg.addColorStop(1, "#0b0c0e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle radial Flame Orange ambient corner glow (<8% accent)
    const glow = ctx.createRadialGradient(900, 180, 20, 900, 180, 420);
    glow.addColorStop(0, "rgba(255, 90, 31, 0.16)");
    glow.addColorStop(1, "rgba(255, 90, 31, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1350);

    // Outer 1px editorial frame
    drawRoundedRect(ctx, 44, 44, 992, 1262, 32);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header: GymAI wordmark + Date
    ctx.textBaseline = "top";
    ctx.font = '800 44px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#f4f4f5";
    ctx.fillText("Gym", 96, 104);
    const gymWidth = ctx.measureText("Gym").width;
    ctx.fillStyle = "#ff5a1f";
    ctx.fillText("AI", 96 + gymWidth, 104);

    ctx.font = '600 26px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#a1a1aa";
    ctx.textAlign = "right";
    ctx.fillText(dateText, 984, 114);
    ctx.textAlign = "left";

    // Hairline divider
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(96, 192);
    ctx.lineTo(984, 192);
    ctx.stroke();

    // Exercise eyebrow + name
    ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#ff5a1f";
    ctx.fillText("THÀNH TÍCH SỨC MẠNH 1RM", 96, 256);

    ctx.font = '800 64px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#f4f4f5";
    ctx.fillText(exerciseLabel, 96, 304);

    // Giant 1RM Metric
    ctx.font = '800 164px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#ff5a1f";
    ctx.fillText(formatViKg(estimated1RM), 96, 440);

    // Formula subtitle
    ctx.font = '600 34px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(`Mức tập ghi nhận: ${formatViKg(weightKg)} × ${reps} lần`, 96, 646);

    // 3 Training Zone Cards
    const cardY = 780;
    const cardW = 280;
    const cardH = 260;
    const gap = 24;

    zones.forEach((zone, index) => {
      const cardX = 96 + index * (cardW + gap);
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
      ctx.fillStyle = "#16181d";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillStyle = "#ff5a1f";
      ctx.fillText(zone.pctLabel, cardX + 28, cardY + 32);

      ctx.font = '600 24px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillStyle = "#a1a1aa";
      ctx.fillText(zone.label, cardX + 28, cardY + 72);

      ctx.font = '800 44px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillStyle = "#f4f4f5";
      ctx.fillText(formatViKg(zone.targetKg), cardX + 28, cardY + 156);
    });

    // Footer caption
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.beginPath();
    ctx.moveTo(96, 1146);
    ctx.lineTo(984, 1146);
    ctx.stroke();

    ctx.font = '600 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#71717a";
    ctx.fillText("Công thức Epley chuẩn thể lực · Phân tích bởi GymAI", 96, 1192);

    const slug = slugifyExercise(exerciseLabel);
    const link = document.createElement("a");
    link.download = `gymai-${slug}-${estimated1RM}kg.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div
      className="gymai-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="gymai-share-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="gymai-share-modal__head">
          <div>
            <h2 id={titleId} className="gymai-share-modal__title">
              Thẻ thành tích 1RM
            </h2>
            <p className="gymai-share-modal__sub">
              Định dạng 4:5 chuẩn đăng mạng xã hội hoặc gửi huấn luyện viên.
            </p>
          </div>
          <button
            type="button"
            className="gymai-share-modal__close"
            onClick={onClose}
            aria-label="Đóng cửa sổ thẻ thành tích"
          >
            ✕
          </button>
        </div>

        {/* 4:5 Editorial Obsidian Achievement Card Preview */}
        <div className="gymai-share-card" aria-label={`Xem trước thẻ thành tích ${exerciseLabel}`}>
          <div className="gymai-share-card__top">
            <span className="gymai-share-card__brand">
              Gym<span>AI</span>
            </span>
            <span className="gymai-share-card__date tabular-nums">{dateText}</span>
          </div>

          <div className="gymai-share-card__body">
            <div className="gymai-share-card__eyebrow">Thành tích sức mạnh 1RM</div>
            <div className="gymai-share-card__exercise">{exerciseLabel}</div>
            <div className="gymai-share-card__metric tabular-nums">
              {formatViKg(estimated1RM)}
            </div>
            <div className="gymai-share-card__set tabular-nums">
              {formatViKg(weightKg)} × {reps} lần
            </div>
          </div>

          <div className="gymai-share-card__zones">
            {zones.map((zone) => (
              <div key={zone.pctLabel} className="gymai-share-card__zone">
                <div className="gymai-share-card__zone-pct">{zone.pctLabel}</div>
                <div className="gymai-share-card__zone-label">{zone.label}</div>
                <div className="gymai-share-card__zone-kg tabular-nums">
                  {formatViKg(zone.targetKg)}
                </div>
              </div>
            ))}
          </div>

          <div className="gymai-share-card__foot">
            Ước tính Epley chuẩn thể lực · gymai.vn
          </div>
        </div>

        <div className="gymai-share-modal__actions">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Đóng
          </Button>
          <Button type="button" variant="primary" size="md" onClick={handleDownloadPng}>
            Tải ảnh PNG
          </Button>
        </div>
      </div>
    </div>
  );
}
