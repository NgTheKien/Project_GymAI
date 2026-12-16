import { useEffect, useState } from "react";
import type { PtFrameDto } from "./ptApi";

const SKELETON_EDGES: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

export interface PtSkeletonCanvasProps {
  frames: PtFrameDto[];
  fps: number;
  label?: string;
}

export function PtSkeletonCanvas({ frames, fps, label = "Khung xương 2D" }: PtSkeletonCanvasProps) {
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(true);

  useEffect(() => {
    setFrameIdx(0);
  }, [frames]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const intervalMs = Math.max(90, Math.round(1000 / Math.max(1, fps)));
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, frames, fps]);

  const currentFrame = frames[frameIdx] ?? frames[0];
  const kpMap = new Map<number, { x: number; y: number }>();
  if (currentFrame) {
    for (const kp of currentFrame.keypoints) {
      if ((kp.visibility ?? 1) >= 0.35) {
        kpMap.set(kp.index, { x: kp.x * 320, y: kp.y * 240 });
      }
    }
  }

  return (
    <div className="gymai-skeleton-replay">
      <div className="gymai-skeleton-replay__stage">
        <div className="gymai-skeleton-replay__hud-top">
          <span className="gymai-skeleton-replay__pill">
            <span className="gymai-skeleton-replay__dot" />
            <span>{label}</span>
          </span>
          <span className="gymai-skeleton-replay__rep-tag tabular-nums">
            Khung {frames.length > 0 ? frameIdx + 1 : 0}/{frames.length} · {fps} FPS
          </span>
        </div>

        <svg
          viewBox="0 0 320 240"
          role="img"
          aria-label="Phát lại khung xương 2D"
          style={{ width: "100%", height: "auto", aspectRatio: "4 / 3", display: "block", background: "#0b0c0e" }}
        >
          {frames.length === 0 ? (
            <text x="160" y="122" textAnchor="middle" fill="#a1a1aa" fontSize="12">
              Không có dữ liệu khung hình 2D
            </text>
          ) : (
            <>
              {SKELETON_EDGES.map(([a, b]) => {
                const p1 = kpMap.get(a);
                const p2 = kpMap.get(b);
                if (!p1 || !p2) return null;
                return (
                  <line
                    key={`${a}-${b}`}
                    x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                    stroke="#ff8a5b" strokeWidth="2.8" strokeLinecap="round"
                  />
                );
              })}
              {Array.from(kpMap.entries()).map(([idx, pt]) => (
                <circle
                  key={idx}
                  cx={pt.x} cy={pt.y} r="4.5"
                  fill={idx === 25 || idx === 26 ? "#ff5a1f" : "#4ade80"}
                  stroke="#0b0c0e" strokeWidth="1.2"
                />
              ))}
            </>
          )}
        </svg>
      </div>

      {frames.length > 1 && (
        <div className="gymai-skeleton-replay__controls">
          <div className="gymai-skeleton-replay__control-row">
            <button
              type="button"
              className="gymai-skeleton-replay__play-btn"
              onClick={() => setPlaying((prev) => !prev)}
            >
              {playing ? "⏸ Tạm dừng" : "▶ Phát tiếp"}
            </button>
            <input
              type="range"
              min={0}
              max={frames.length - 1}
              value={frameIdx}
              onChange={(e) => {
                setPlaying(false);
                setFrameIdx(Number(e.target.value));
              }}
              className="gymai-skeleton-replay__scrubber"
              style={{ flex: 1 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
