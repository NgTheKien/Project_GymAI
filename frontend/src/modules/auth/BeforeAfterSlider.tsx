import { useState } from "react";
import { BiomechanicalHudOverlay } from "../../shared/components/BiomechanicalHudOverlay";

export interface BeforeAfterSliderProps {
  initialPosition?: number;
}

export function BeforeAfterSlider({ initialPosition = 52 }: BeforeAfterSliderProps) {
  const [pos, setPos] = useState<number>(initialPosition);

  return (
    <div className="gymai-compare" data-compare-pos={pos}>
      <div className="gymai-compare__header">
        <div>
          <div className="gymai-compare__eyebrow">So sánh trực quan · Mô phỏng minh họa</div>
          <h2 className="gymai-compare__title">
            <span>Tự tập đoán mò</span>
            <span className="gymai-compare__vs" aria-hidden="true">
              vs
            </span>
            <span className="gymai-compare__title-accent">GymAI + PT duyệt 2 lớp</span>
          </h2>
          <p className="gymai-compare__sub">
            Kéo thanh trượt sang trái hoặc phải để thấy sự khác biệt giữa tập theo cảm tính và
            phân tích góc khớp minh bạch có Huấn luyện viên xác nhận.
          </p>
        </div>

        <span className="gymai-compare__demo-pill">MÔ PHỎNG MINH HỌA</span>
      </div>

      <div className="gymai-compare__stage gymai-photo-dark-surface">
        {/* Left Layer (Underneath): Muted Grayscale — Tự tập không có AI */}
        <div className="gymai-compare__layer gymai-compare__layer--before">
          <img
            src="/images/hero-squat.png"
            alt="Tự tập Squat không có phân tích góc khớp"
            className="gymai-compare__img gymai-compare__img--before"
            draggable={false}
          />
          <div className="gymai-compare__scrim" aria-hidden="true" />
          <span className="gymai-compare__badge gymai-compare__badge--before">
            TỰ TẬP KHÔNG CÓ AI
          </span>
          <div className="gymai-compare__note gymai-compare__note--before">
            Khó tự nhìn góc hạ hông &amp; hiện tượng đổ gối
          </div>
        </div>

        {/* Right Layer (Clipped Overlay): Vivid + Biomechanical HUD — GymAI + PT duyệt 2 lớp */}
        <div
          className="gymai-compare__layer gymai-compare__layer--after"
          style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
        >
          <img
            src="/images/hero-squat.png"
            alt="Phân tích Squat với GymAI và Huấn luyện viên duyệt 2 lớp"
            className="gymai-compare__img"
            draggable={false}
          />
          <div className="gymai-compare__scrim" aria-hidden="true" />
          <BiomechanicalHudOverlay preset="squat" />
          <span className="gymai-compare__badge gymai-compare__badge--after">
            GYMAI + PT DUYỆT 2 LỚP
          </span>
          <div className="gymai-compare__note gymai-compare__note--after">
            <span className="gymai-pulse-dot" aria-hidden="true" />
            <span>Phát hiện gối đổ 11° · PT xác nhận</span>
          </div>
        </div>

        {/* Vertical Flame Orange Divider & Tactile Grab Handle */}
        <div
          className="gymai-compare__divider"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="gymai-compare__handle">↔</span>
        </div>

        {/* Full-Frame Invisible Range Input for 60fps Mouse & Touch Drag */}
        <input
          type="range"
          min={10}
          max={90}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Kéo để so sánh trước và sau khi dùng GymAI"
          className="gymai-compare__range"
        />
      </div>
    </div>
  );
}
