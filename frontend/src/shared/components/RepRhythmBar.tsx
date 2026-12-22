import { useState } from "react";

export type RepRhythmStatus = "ok" | "warn" | "slow";

export interface RepRhythmItem {
  rep: number;
  durationSec: number;
  status: RepRhythmStatus;
  note: string;
}

export interface RepRhythmBarProps {
  reps: RepRhythmItem[];
  initialRep?: number;
  selectedRep?: number;
  onSelectRep?: (rep: number) => void;
}

const STATUS_COLOR: Record<RepRhythmStatus, string> = {
  ok: "#B8F22C",
  warn: "#F59E0B",
  slow: "#F87171",
};

const STATUS_GRADIENT: Record<RepRhythmStatus, string> = {
  ok: "linear-gradient(180deg, #B8F22C 0%, #65A30D 100%)",
  warn: "linear-gradient(180deg, #FBBF24 0%, #D97706 100%)",
  slow: "linear-gradient(180deg, #F87171 0%, #DC2626 100%)",
};

const STATUS_GLOW: Record<RepRhythmStatus, string> = {
  ok: "0 0 10px rgba(184, 242, 44, 0.35)",
  warn: "0 0 10px rgba(245, 158, 11, 0.35)",
  slow: "0 0 10px rgba(248, 113, 113, 0.35)",
};

const STATUS_LABEL: Record<RepRhythmStatus, string> = {
  ok: "Đạt chuẩn",
  warn: "Cần chỉnh",
  slow: "Chậm nhịp",
};

function formatDurationVi(seconds: number): string {
  return `${seconds.toFixed(1).replace(".", ",")} giây`;
}

export function RepRhythmBar({
  reps,
  initialRep,
  selectedRep: controlledRep,
  onSelectRep,
}: RepRhythmBarProps) {
  const fallbackRep = reps[0]?.rep ?? 1;
  const [internalRep, setInternalRep] = useState<number>(initialRep ?? fallbackRep);
  const selectedRep = controlledRep ?? internalRep;

  if (reps.length === 0) {
    return null;
  }

  const active = reps.find((item) => item.rep === selectedRep) ?? reps[0];
  const maxDuration = Math.max(...reps.map((item) => item.durationSec), 1);

  const handleSelect = (repNumber: number) => {
    setInternalRep(repNumber);
    onSelectRep?.(repNumber);
  };

  return (
    <div className="gymai-rep-rhythm" data-active-rep={active.rep}>
      <div className="gymai-rep-rhythm__head">
        <span className="gymai-rep-rhythm__title">Nhịp từng lần lặp</span>
        <span className="gymai-rep-rhythm__hint">Chọn từng lần để xem nhận xét</span>
      </div>

      <div className="gymai-rep-rhythm__chart">
        <div className="gymai-rep-rhythm__grid" aria-hidden="true">
          <span className="gymai-rep-rhythm__gridline" />
          <span className="gymai-rep-rhythm__gridline" />
          <span className="gymai-rep-rhythm__gridline" />
        </div>

        <div
          className="gymai-rep-rhythm__bars"
          role="group"
          aria-label="Biểu đồ nhịp theo từng lần lặp"
        >
          {reps.map((item) => {
            const isSelected = item.rep === active.rep;
            const heightPct = Math.max(24, Math.round((item.durationSec / maxDuration) * 100));

            return (
              <button
                key={item.rep}
                type="button"
                className={`gymai-rep-rhythm__col ${
                  isSelected ? "gymai-rep-rhythm__col--active" : ""
                }`}
                aria-pressed={isSelected}
                onClick={() => handleSelect(item.rep)}
              >
                <span className="gymai-rep-rhythm__sec tabular-nums">
                  {item.durationSec.toFixed(1).replace(".", ",")}s
                </span>
                <span className="gymai-rep-rhythm__track" aria-hidden="true">
                  <span
                    className={`gymai-rep-rhythm__fill ${
                      isSelected ? "gymai-rep-rhythm__fill--active" : ""
                    }`}
                    style={{
                      height: `${heightPct}%`,
                      background: STATUS_GRADIENT[item.status],
                      boxShadow: isSelected ? STATUS_GLOW[item.status] : undefined,
                    }}
                  />
                </span>
                <span className="gymai-rep-rhythm__label">Lần {item.rep}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="gymai-rep-rhythm__readout" aria-live="polite">
        <span
          className="gymai-rep-rhythm__status-dot"
          style={{ backgroundColor: STATUS_COLOR[active.status] }}
          aria-hidden="true"
        />
        <span className="gymai-rep-rhythm__detail tabular-nums">
          Lần {active.rep} · {formatDurationVi(active.durationSec)} · {active.note}
        </span>
        <span className={`gymai-rep-rhythm__badge gymai-rep-rhythm__badge--${active.status}`}>
          {STATUS_LABEL[active.status]}
        </span>
      </div>
    </div>
  );
}
