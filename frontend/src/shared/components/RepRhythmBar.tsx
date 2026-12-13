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
  ok: "#4ade80",
  warn: "#ff5a1f",
  slow: "#f87171",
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

      <div
        className="gymai-rep-rhythm__bars"
        role="group"
        aria-label="Biểu đồ nhịp theo từng lần lặp"
      >
        {reps.map((item) => {
          const isSelected = item.rep === active.rep;
          const heightPct = Math.max(26, Math.round((item.durationSec / maxDuration) * 100));
          const barColor = STATUS_COLOR[item.status];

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
                  className="gymai-rep-rhythm__fill"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: barColor,
                  }}
                />
              </span>
              <span className="gymai-rep-rhythm__label">Lần {item.rep}</span>
            </button>
          );
        })}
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
        <span className="gymai-rep-rhythm__badge">{STATUS_LABEL[active.status]}</span>
      </div>
    </div>
  );
}
