import { useState } from "react";
import {
  countExercisesForMuscle,
  getMuscleGroupMeta,
  type MuscleGroupId,
} from "./trainingAtlasData";

interface BodyZoneShape {
  muscleId: MuscleGroupId;
  side: "FRONT" | "BACK";
  polygons: string[];
}

const BODY_ZONES: BodyZoneShape[] = [
  // FRONT VIEW (viewBox 0 0 220 420)
  { muscleId: "NECK", side: "FRONT", polygons: ["98,54 122,54 124,72 96,72"] },
  { muscleId: "CHEST", side: "FRONT", polygons: ["76,82 108,82 108,116 74,112", "112,82 144,82 146,112 112,116"] },
  { muscleId: "SHOULDERS", side: "FRONT", polygons: ["56,78 75,78 72,106 52,102", "145,78 164,78 168,102 148,106"] },
  { muscleId: "BICEPS", side: "FRONT", polygons: ["50,106 68,108 64,148 46,144", "152,108 170,106 174,144 156,148"] },
  { muscleId: "FOREARMS", side: "FRONT", polygons: ["44,152 62,154 56,198 38,194", "158,154 176,152 182,194 164,198"] },
  { muscleId: "HANDS", side: "FRONT", polygons: ["36,202 54,204 50,224 34,220", "166,204 184,202 186,220 170,224"] },
  { muscleId: "ABS", side: "FRONT", polygons: ["92,120 128,120 126,184 94,184"] },
  { muscleId: "OBLIQUES", side: "FRONT", polygons: ["76,118 90,120 92,182 78,176", "130,120 144,118 142,176 128,182"] },
  { muscleId: "HIP_FLEXORS", side: "FRONT", polygons: ["80,184 104,188 96,208 76,202", "116,188 140,184 144,202 124,208"] },
  { muscleId: "ADDUCTORS", side: "FRONT", polygons: ["96,210 108,210 106,274 92,270", "112,210 124,210 128,270 114,274"] },
  { muscleId: "QUADS", side: "FRONT", polygons: ["72,206 94,210 90,286 68,282", "126,210 148,206 152,282 130,286"] },
  { muscleId: "IT_BAND", side: "FRONT", polygons: ["64,210 71,210 67,282 61,280", "149,210 156,210 159,280 153,282"] },

  // BACK VIEW (viewBox 0 0 220 420)
  { muscleId: "TRAPS", side: "BACK", polygons: ["86,66 134,66 146,88 110,114 74,88"] },
  { muscleId: "UPPER_BACK", side: "BACK", polygons: ["82,94 138,94 134,132 86,132"] },
  { muscleId: "LATS", side: "BACK", polygons: ["72,114 86,134 90,174 74,162", "134,134 148,114 146,162 130,174"] },
  { muscleId: "TRICEPS", side: "BACK", polygons: ["50,104 68,106 64,148 46,144", "152,106 170,104 174,144 156,148"] },
  { muscleId: "LOWER_BACK", side: "BACK", polygons: ["90,136 130,136 128,178 92,178"] },
  { muscleId: "GLUTES", side: "BACK", polygons: ["76,180 109,180 108,224 72,218", "111,180 144,180 148,218 112,224"] },
  { muscleId: "ABDUCTORS", side: "BACK", polygons: ["66,184 75,184 72,216 64,212", "145,184 154,184 156,212 148,216"] },
  { muscleId: "HAMSTRINGS", side: "BACK", polygons: ["74,226 106,226 102,290 72,286", "114,226 146,226 148,286 118,290"] },
  { muscleId: "CALVES", side: "BACK", polygons: ["74,302 100,302 96,368 76,368", "120,302 146,302 144,368 124,368"] },
  { muscleId: "FEET", side: "BACK", polygons: ["74,374 100,374 102,394 70,394", "120,374 146,374 150,394 118,394"] },
];

export interface AnatomicalAtlasMapProps {
  selectedMuscle: MuscleGroupId | null;
  onSelectMuscle: (id: MuscleGroupId) => void;
}

export function AnatomicalAtlasMap({
  selectedMuscle,
  onSelectMuscle,
}: AnatomicalAtlasMapProps) {
  const [viewSide, setViewSide] = useState<"FRONT" | "BACK">("FRONT");
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroupId | null>(null);

  const activeId = hoveredMuscle ?? selectedMuscle;
  const activeMeta = activeId ? getMuscleGroupMeta(activeId) : null;
  const zones = BODY_ZONES.filter((z) => z.side === viewSide);

  return (
    <div
      className="gymai-card"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        padding: 20,
      }}
    >
      <div
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.07em",
            color: "var(--brand-orange)",
          }}
        >
          Bản đồ giải phẫu 22 nhóm cơ
        </span>

        <div className="gymai-segmented" role="tablist" aria-label="Góc nhìn giải phẫu">
          <button
            type="button"
            role="tab"
            aria-selected={viewSide === "FRONT"}
            className={`gymai-segmented__btn ${
              viewSide === "FRONT" ? "gymai-segmented__btn--active" : ""
            }`}
            onClick={() => setViewSide("FRONT")}
          >
            Mặt trước
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewSide === "BACK"}
            className={`gymai-segmented__btn ${
              viewSide === "BACK" ? "gymai-segmented__btn--active" : ""
            }`}
            onClick={() => setViewSide("BACK")}
          >
            Mặt sau
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 220 410"
        role="img"
        aria-label={`Bản đồ nhóm cơ ${viewSide === "FRONT" ? "mặt trước" : "mặt sau"}`}
        style={{ width: "100%", maxWidth: 230, height: "auto", display: "block" }}
      >
        {/* Silhouette Head & Torso */}
        <circle
          cx="110"
          cy="30"
          r="20"
          fill="var(--bg-elevated)"
          stroke="var(--border-subtle)"
          strokeWidth="1.5"
        />
        <path
          d="M72,76 L148,76 L154,186 L148,292 L144,394 L118,394 L114,226 L106,226 L102,394 L76,394 L72,292 L66,186 Z"
          fill="var(--bg-surface)"
          stroke="var(--border-subtle)"
          strokeWidth="1.5"
        />

        {/* Interactive Muscle Polygons */}
        {zones.map((zone) => {
          const isSelected = selectedMuscle === zone.muscleId;
          const isHovered = hoveredMuscle === zone.muscleId;
          const fill = isSelected
            ? "#ff5a1f"
            : isHovered
              ? "rgba(255, 90, 31, 0.65)"
              : "rgba(255, 90, 31, 0.16)";
          const stroke = isSelected || isHovered ? "#ff8a5b" : "rgba(255, 255, 255, 0.22)";

          return (
            <g
              key={`${zone.side}-${zone.muscleId}`}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHoveredMuscle(zone.muscleId)}
              onMouseLeave={() => setHoveredMuscle(null)}
              onClick={() => onSelectMuscle(zone.muscleId)}
            >
              {zone.polygons.map((pts, i) => (
                <polygon
                  key={i}
                  points={pts}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              ))}
            </g>
          );
        })}
      </svg>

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
            Di chuột hoặc chạm vào vùng cơ trên cơ thể để xem tên, rồi nhấn để lọc bài tập.
          </span>
        )}
      </div>
    </div>
  );
}
