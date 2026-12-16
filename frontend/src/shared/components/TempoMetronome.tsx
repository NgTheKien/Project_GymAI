import { useEffect, useState } from "react";
import { Button } from "./Button";

const REST_PRESETS = [60, 90, 120] as const;
const RING_RADIUS = 32;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const TEMPO_PHASES = [
  { id: "eccentric", label: "Hạ tạ · 3s", shortLabel: "Hạ tạ", seconds: 3 },
  { id: "pause", label: "Giữ đáy · 1s", shortLabel: "Giữ đáy", seconds: 1 },
  { id: "concentric", label: "Đẩy lên · 1s", shortLabel: "Đẩy lên", seconds: 1 },
] as const;

const TEMPO_CYCLE_SECONDS = 5;

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getTempoPhaseState(elapsedSec: number) {
  const pos = elapsedSec % TEMPO_CYCLE_SECONDS;
  const repCount = Math.floor(elapsedSec / TEMPO_CYCLE_SECONDS) + 1;
  if (pos < 3) {
    return { phaseIndex: 0, phaseSecond: pos + 1, repCount };
  }
  if (pos === 3) {
    return { phaseIndex: 1, phaseSecond: 1, repCount };
  }
  return { phaseIndex: 2, phaseSecond: 1, repCount };
}

export interface TempoMetronomeProps {
  defaultExpanded?: boolean;
}

export function TempoMetronome({ defaultExpanded = false }: TempoMetronomeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  // Rest timer state
  const [presetSec, setPresetSec] = useState<number>(90);
  const [remainingSec, setRemainingSec] = useState<number>(90);
  const [restRunning, setRestRunning] = useState<boolean>(false);

  // 3-1-1 Tempo cue state
  const [tempoRunning, setTempoRunning] = useState<boolean>(false);
  const [tempoElapsed, setTempoElapsed] = useState<number>(0);

  useEffect(() => {
    if (!restRunning) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning]);

  useEffect(() => {
    if (!tempoRunning) return;
    const timer = window.setInterval(() => {
      setTempoElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tempoRunning]);

  const handleSelectPreset = (sec: number) => {
    setPresetSec(sec);
    setRemainingSec(sec);
    setRestRunning(false);
  };

  const handleToggleRest = () => {
    if (remainingSec === 0) {
      setRemainingSec(presetSec);
    }
    setRestRunning((prev) => !prev);
  };

  const handleResetRest = () => {
    setRestRunning(false);
    setRemainingSec(presetSec);
  };

  const handleToggleTempo = () => {
    setTempoRunning((prev) => {
      if (prev) {
        return false;
      }
      setTempoElapsed(0);
      return true;
    });
  };

  const progress = presetSec > 0 ? remainingSec / presetSec : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, progress)));
  const tempoState = getTempoPhaseState(tempoElapsed);
  const activePhase = TEMPO_PHASES[tempoState.phaseIndex];

  const compactStatus = restRunning
    ? `Nghỉ ${formatClock(remainingSec)}`
    : tempoRunning
      ? `${activePhase.shortLabel} · Nhịp ${tempoState.repCount}`
      : "Sẵn sàng tại giàn tạ";

  return (
    <section
      className={`gymai-tempo ${expanded ? "gymai-tempo--open" : ""}`}
      aria-label="Đồng hồ nghỉ giữa hiệp và nhịp Tempo 3-1-1"
    >
      <div className="gymai-tempo__bar">
        <div className="gymai-tempo__bar-left">
          <span className="gymai-tempo__eyebrow">Tiện ích phòng tập</span>
          <h2 className="gymai-tempo__title">Nghỉ giữa hiệp &amp; Nhịp Tempo (3-1-1)</h2>
        </div>

        <div className="gymai-tempo__bar-right">
          <span
            className={`gymai-tempo__status tabular-nums ${
              restRunning || tempoRunning ? "gymai-tempo__status--live" : ""
            }`}
          >
            {(restRunning || tempoRunning) && (
              <span className="gymai-pulse-dot" aria-hidden="true" />
            )}
            {compactStatus}
          </span>
          <button
            type="button"
            className="gymai-tempo__toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Thu gọn" : "Mở tiện ích"}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="gymai-tempo__grid">
          {/* Left: Rest Timer */}
          <div className="gymai-tempo__panel">
            <div className="gymai-tempo__panel-head">
              <span className="gymai-tempo__panel-title">Nghỉ giữa hiệp</span>
              <div className="gymai-tempo__presets" role="group" aria-label="Chọn thời gian nghỉ">
                {REST_PRESETS.map((sec) => {
                  const active = presetSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      className={`gymai-tempo__preset ${
                        active ? "gymai-tempo__preset--active" : ""
                      }`}
                      onClick={() => handleSelectPreset(sec)}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="gymai-tempo__timer-row">
              <div className="gymai-tempo__ring-wrap" aria-label={`Còn lại ${formatClock(remainingSec)}`}>
                <svg className="gymai-tempo__ring-svg" viewBox="0 0 80 80" aria-hidden="true">
                  <circle className="gymai-tempo__ring-track" cx="40" cy="40" r={RING_RADIUS} />
                  <circle
                    className="gymai-tempo__ring-arc"
                    cx="40"
                    cy="40"
                    r={RING_RADIUS}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <span className="gymai-tempo__ring-val tabular-nums">
                  {formatClock(remainingSec)}
                </span>
              </div>

              <div className="gymai-tempo__timer-meta">
                <div className="gymai-tempo__timer-hint">
                  {remainingSec === 0
                    ? "Hết giờ nghỉ — vào hiệp tiếp theo."
                    : restRunning
                      ? "Đang đếm ngược phục hồi ATP."
                      : `Mốc nghỉ ${presetSec} giây chuẩn sức mạnh.`}
                </div>
                <div className="gymai-tempo__actions">
                  <Button type="button" variant="primary" size="sm" onClick={handleToggleRest}>
                    {restRunning ? "Tạm dừng" : remainingSec === 0 ? "Chạy lại" : "Bắt đầu"}
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={handleResetRest}>
                    Đặt lại
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: 3-1-1 Tempo Cue */}
          <div className="gymai-tempo__panel">
            <div className="gymai-tempo__panel-head">
              <span className="gymai-tempo__panel-title">Nhịp Tempo (3-1-1)</span>
              <span className="gymai-tempo__rep-badge tabular-nums">
                {tempoRunning ? `Lần lặp #${tempoState.repCount}` : "5 giây / nhịp"}
              </span>
            </div>

            <div className="gymai-tempo__phases" aria-live="polite">
              {TEMPO_PHASES.map((phase, index) => {
                const isActive = tempoRunning && tempoState.phaseIndex === index;
                return (
                  <div
                    key={phase.id}
                    className={`gymai-tempo__phase ${
                      isActive ? "gymai-tempo__phase--active" : ""
                    }`}
                  >
                    <span className="gymai-tempo__phase-name">{phase.label}</span>
                    <span className="gymai-tempo__phase-sec tabular-nums">
                      {isActive ? `${tempoState.phaseSecond}/${phase.seconds}s` : `${phase.seconds}s`}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="gymai-tempo__tempo-foot">
              <span className="gymai-tempo__timer-hint">
                Kiểm soát pha hạ tạ chậm giúp ổn định khớp và giảm lệch trục.
              </span>
              <Button
                type="button"
                variant={tempoRunning ? "secondary" : "primary"}
                size="sm"
                onClick={handleToggleTempo}
              >
                {tempoRunning ? "Dừng nhịp" : "Bật nhịp Tempo"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
