import {
  BACK_SHAPES,
  FRONT_SHAPES,
  type BodyPart,
  type BodyShape,
  type MuscleKey,
} from "./bodyShapes";

export type MuscleJointFocus = "squat" | "bench" | "deadlift" | "posture";

export interface MuscleJointMapProps {
  focus: MuscleJointFocus;
  highlightedLabel?: string;
}

interface FocusMeta {
  eyebrow: string;
  caption: string;
  targetTag: string;
  primary: MuscleKey[];
  secondary: MuscleKey[];
  primaryLabels: string[];
  secondaryLabels: string[];
}

const FOCUS_META: Record<MuscleJointFocus, FocusMeta> = {
  squat: {
    eyebrow: "Bản đồ cơ & khớp · Squat",
    caption: "Vùng chịu lực: Đùi trước · Điểm chú ý: Khớp gối",
    targetTag: "Đùi trước & khớp gối",
    primary: ["quadriceps", "gluteal"],
    secondary: ["lower-back", "hamstring", "calves"],
    primaryLabels: ["Đùi trước", "Mông"],
    secondaryLabels: ["Lưng dưới", "Đùi sau"],
  },
  bench: {
    eyebrow: "Bản đồ cơ & khớp · Bench Press",
    caption: "Vùng chịu lực: Ngực & vai · Điểm chú ý: Khuỷu tay",
    targetTag: "Ngực, vai & khuỷu tay",
    primary: ["chest"],
    secondary: ["front-deltoids", "triceps"],
    primaryLabels: ["Ngực"],
    secondaryLabels: ["Vai trước", "Tay sau"],
  },
  deadlift: {
    eyebrow: "Bản đồ cơ & khớp · Deadlift",
    caption: "Vùng chịu lực: Đùi sau & mông · Điểm chú ý: Lưng dưới",
    targetTag: "Đùi sau, mông & lưng dưới",
    primary: ["lower-back", "hamstring", "gluteal"],
    secondary: ["upper-back", "trapezius"],
    primaryLabels: ["Lưng dưới", "Đùi sau", "Mông"],
    secondaryLabels: ["Lưng trên"],
  },
  posture: {
    eyebrow: "Bản đồ trục tư thế",
    caption: "Vùng kiểm tra: Cổ, vai & cột sống",
    targetTag: "Cổ, vai & cột sống",
    primary: ["neck", "trapezius", "upper-back"],
    secondary: ["front-deltoids", "back-deltoids", "lower-back"],
    primaryLabels: ["Cổ", "Vai", "Lưng trên"],
    secondaryLabels: ["Cột sống lưng dưới"],
  },
};

function resolveMuscle(part: BodyPart): MuscleKey | null {
  if (part === "head" || part === "knees") return null;
  if (part === "soleus") return "calves";
  return part;
}

function renderSilhouette(
  shapes: BodyShape[],
  viewLabel: string,
  primary: MuscleKey[],
  secondary: MuscleKey[],
  focus: MuscleJointFocus
) {
  return (
    <figure className="gymai-muscle-map__fig">
      <svg
        className="gymai-muscle-map__svg"
        viewBox="-10 -10 1020 2230"
        role="img"
        aria-label={`${viewLabel} — ${FOCUS_META[focus].eyebrow}`}
      >
        {shapes.map(({ part, points }) => {
          const muscle = resolveMuscle(part);
          if (!muscle) {
            return (
              <g key={part} className="gymai-muscle-map__part gymai-muscle-map__part--static">
                {points.map((pts) => (
                  <polygon key={pts} points={pts} />
                ))}
              </g>
            );
          }

          const tier = primary.includes(muscle)
            ? "gymai-muscle-map__part--primary"
            : secondary.includes(muscle)
              ? "gymai-muscle-map__part--secondary"
              : "";

          return (
            <g key={part} className={`gymai-muscle-map__part ${tier}`.trim()}>
              {points.map((pts) => (
                <polygon key={pts} points={pts} />
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="gymai-muscle-map__figcap">{viewLabel}</figcaption>
    </figure>
  );
}

export function MuscleJointMap({ focus, highlightedLabel }: MuscleJointMapProps) {
  const meta = FOCUS_META[focus];
  const captionText = highlightedLabel ?? meta.caption;

  return (
    <div className="gymai-muscle-map" data-muscle-focus={focus}>
      <div className="gymai-muscle-map__stage">
        <div className="gymai-muscle-map__bodies">
          {renderSilhouette(FRONT_SHAPES, "Mặt trước", meta.primary, meta.secondary, focus)}
          {renderSilhouette(BACK_SHAPES, "Mặt sau", meta.primary, meta.secondary, focus)}
        </div>
      </div>

      <div className="gymai-muscle-map__info">
        <div className="gymai-muscle-map__eyebrow">{meta.eyebrow}</div>
        <div className="gymai-muscle-map__caption">{captionText}</div>

        <div className="gymai-muscle-map__pills">
          {meta.primaryLabels.map((label) => (
            <span key={label} className="gymai-muscle-map__pill gymai-muscle-map__pill--primary">
              <span className="gymai-muscle-map__dot gymai-muscle-map__dot--joint" aria-hidden="true" />
              {label}
            </span>
          ))}
          {meta.secondaryLabels.map((label) => (
            <span key={label} className="gymai-muscle-map__pill gymai-muscle-map__pill--secondary">
              <span className="gymai-muscle-map__dot gymai-muscle-map__dot--muscle" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>

        <div className="gymai-muscle-map__legend">
          <span className="gymai-muscle-map__legend-item">
            <span className="gymai-muscle-map__dot gymai-muscle-map__dot--joint" aria-hidden="true" />
            <span>Nhóm cơ chính</span>
          </span>
          <span className="gymai-muscle-map__legend-item">
            <span className="gymai-muscle-map__dot gymai-muscle-map__dot--muscle" aria-hidden="true" />
            <span>Cơ hỗ trợ · {meta.targetTag}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
