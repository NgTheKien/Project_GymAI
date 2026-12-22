import { useMemo, useState } from "react";
import { BACK, FRONT } from "./bodyShapes";
import "./gymflow-muscle-map.css";
import { MUSCLE_BY_KEY, type MuscleKey } from "./anatomy";
import {
  countExercisesForMuscle,
  getMuscleGroupMeta,
  type MuscleGroupId,
} from "./trainingAtlasData";

const ATLAS_TO_KEYS: Record<MuscleGroupId, MuscleKey[]> = {
  NECK: ["neck"],
  TRAPS: ["trapezius"],
  SHOULDERS: ["front-deltoids", "side-deltoids", "back-deltoids"],
  CHEST: ["chest"],
  UPPER_BACK: ["upper-back"],
  LATS: ["lats"],
  LOWER_BACK: ["lower-back"],
  BICEPS: ["biceps"],
  TRICEPS: ["triceps"],
  FOREARMS: ["forearm"],
  ABS: ["abs"],
  OBLIQUES: ["obliques"],
  GLUTES: ["gluteal"],
  QUADS: ["quadriceps"],
  HAMSTRINGS: ["hamstring"],
  ADDUCTORS: ["adductor"],
  ABDUCTORS: ["abductors"],
  HIP_FLEXORS: ["abductors"],
  IT_BAND: ["abductors", "quadriceps"],
  CALVES: ["calves"],
  HANDS: ["forearm"],
  FEET: ["calves"],
};

const KEY_TO_ATLAS: Partial<Record<MuscleKey, MuscleGroupId>> = {};
(Object.keys(ATLAS_TO_KEYS) as MuscleGroupId[]).forEach((gid) => {
  ATLAS_TO_KEYS[gid].forEach((k) => {
    KEY_TO_ATLAS[k] = gid;
  });
});

export interface GymFlowMuscleMapProps {
  selectedMuscle: MuscleGroupId | null;
  onSelectMuscle: (id: MuscleGroupId) => void;
}

export function GymFlowMuscleMap({ selectedMuscle, onSelectMuscle }: GymFlowMuscleMapProps) {
  const [side, setSide] = useState<"FRONT" | "BACK">("FRONT");
  const [hoveredKey, setHoveredKey] = useState<MuscleKey | null>(null);

  const activeKeys = useMemo(() => {
    if (!selectedMuscle) return new Set<MuscleKey>();
    return new Set<MuscleKey>(ATLAS_TO_KEYS[selectedMuscle] ?? []);
  }, [selectedMuscle]);

  const shownKey: MuscleKey | null =
    hoveredKey ?? (selectedMuscle ? (ATLAS_TO_KEYS[selectedMuscle]?.[0] ?? null) : null);
  const shownEntry = shownKey ? MUSCLE_BY_KEY[shownKey] : null;
  const shownAtlasId = shownKey ? (KEY_TO_ATLAS[shownKey] ?? selectedMuscle) : null;
  const activeMeta = shownAtlasId ? getMuscleGroupMeta(shownAtlasId) : null;

  const shapes = side === "FRONT" ? FRONT : BACK;

  return (
    <div className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Bản đồ cơ</span>
        <div className="gymai-segmented" role="tablist" aria-label="Mặt cơ thể">
          <button
            type="button"
            role="tab"
            aria-selected={side === "FRONT"}
            className={`gymai-segmented__btn ${side === "FRONT" ? "gymai-segmented__btn--active" : ""}`}
            onClick={() => setSide("FRONT")}
          >
            Trước
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={side === "BACK"}
            className={`gymai-segmented__btn ${side === "BACK" ? "gymai-segmented__btn--active" : ""}`}
            onClick={() => setSide("BACK")}
          >
            Sau
          </button>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center" }}>
        <svg
          viewBox="-10 -10 1020 2230"
          role="img"
          aria-label={side === "FRONT" ? "Bản đồ cơ mặt trước" : "Bản đồ cơ mặt sau"}
          style={{ width: "100%", maxWidth: 164, height: "auto", display: "block" }}
        >
          {shapes.map(({ part, points }) => {
            const mKey: MuscleKey | null =
              part === "head" || part === "knees" ? null : part === "soleus" ? "calves" : part;
            const mappedAtlas = mKey ? KEY_TO_ATLAS[mKey] : undefined;
            const isSelected = !!mKey && (activeKeys.has(mKey) || hoveredKey === mKey);

            return (
              <g
                key={part}
                style={{ cursor: mappedAtlas ? "pointer" : "default" }}
                onMouseEnter={() => mKey && setHoveredKey(mKey)}
                onMouseLeave={() => setHoveredKey((prev) => (prev === mKey ? null : prev))}
                onClick={() => {
                  if (mappedAtlas) onSelectMuscle(mappedAtlas);
                }}
              >
                {points.map((pts, i) => (
                  <polygon
                    key={i}
                    points={pts}
                    fill={
                      isSelected
                        ? "var(--brand-orange)"
                        : mKey
                          ? "var(--bg-elevated)"
                          : "var(--bg-surface)"
                    }
                    stroke={isSelected ? "var(--brand-orange)" : "var(--border-subtle)"}
                    strokeWidth={isSelected ? 12 : 5}
                    strokeLinejoin="round"
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      <div
        style={{
          paddingTop: 12,
          borderTop: "1px solid var(--border-row)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Đang chọn</div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            {shownEntry ? shownEntry.label : "Tất cả"}
          </div>
          {shownEntry && (
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
              {shownEntry.hint}
            </div>
          )}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Bài tập</div>
          <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 600, color: "var(--brand-orange)" }}>
            {activeMeta ? countExercisesForMuscle(activeMeta.id) : "—"}
          </div>
        </div>
      </div>
    </div>
  );
}
