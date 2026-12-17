import { useEffect, useMemo, useState } from "react";
import mediaManifestRaw from "./gymflowMediaManifest.json";
import { getMuscleGroupMeta, type AtlasExercise } from "./trainingAtlasData";

const mediaManifest = mediaManifestRaw as { imgDirs?: string[]; gifs?: string[] };

export interface ExerciseMotionPlayerProps {
  exercise: AtlasExercise;
  compact?: boolean;
}

const EXPLICIT_IMG_DIR: Record<string, string> = {
  "barbell-back-squat": "Barbell_Squat",
  "pause-squat": "Front_Barbell_Squat",
  "sumo-barbell-squat": "Sumo_Deadlift",
  "barbell-bench-press": "Barbell_Bench_Press_-_Medium_Grip",
  "dumbbell-bench-press": "Dumbbell_Bench_Press",
  "incline-dumbbell-press": "Incline_Dumbbell_Press",
  "close-grip-bench-press": "Close-Grip_Barbell_Bench_Press",
  "parallel-bar-dip": "Dips_-_Chest_Version",
  "conventional-deadlift": "Barbell_Deadlift",
  "romanian-deadlift": "Romanian_Deadlift",
  "stiff-leg-deadlift": "Stiff-Legged_Dumbbell_Deadlift",
  "overhead-barbell-press": "Standing_Military_Press",
  "dumbbell-lateral-raise": "Side_Lateral_Raise",
  "cable-rear-delt-fly": "Cable_Rear_Delt_Fly",
  "cable-triceps-pushdown": "Triceps_Pushdown",
  "overhead-dumbbell-triceps": "Standing_Dumbbell_Triceps_Extension",
  "standing-barbell-curl": "Barbell_Curl",
  "incline-dumbbell-curl": "Dumbbell_Bicep_Curl",
  "ez-preacher-curl": "Preacher_Curl",
  "seated-wrist-curl": "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench",
  "reverse-grip-ez-curl": "Reverse_Barbell_Curl",
  "plate-pinch-carry": "Plate_Pinch",
  "barbell-shrug": "Barbell_Shrug",
  "dumbbell-shrug": "Dumbbell_Shrug",
  "cable-face-pull": "Face_Pull",
  "seated-cable-row": "Seated_Cable_Rows",
  "chest-supported-tbar-row": "T-Bar_Row_with_Handle",
  "bent-over-barbell-row": "Bent_Over_Barbell_Row",
  "lat-pulldown": "Wide-Grip_Lat_Pulldown",
  "pull-up": "Pullups",
  "straight-arm-cable-pulldown": "Straight-Arm_Pulldown",
  "front-plank": "Plank",
  "kneeling-cable-crunch": "Cable_Crunch",
  "kneeling-cable-chop": "Standing_Cable_Wood_Chop",
  "side-plank": "Side_Bridge",
  "weighted-russian-twist": "Russian_Twist",
  "barbell-hip-thrust": "Barbell_Hip_Thrust",
  "glute-bridge": "Butt_Lift_Bridge",
  "leg-press": "Leg_Press",
  "stability-ball-wall-squat": "Bodyweight_Squat",
  "leg-extension": "Leg_Extensions",
  "seated-leg-curl": "Seated_Leg_Curl",
  "stability-ball-leg-curl": "Lying_Leg_Curls",
  "machine-hip-adduction": "Thigh_Adductor",
  "machine-hip-abduction": "Thigh_Abductor",
  "standing-calf-raise": "Standing_Calf_Raises",
  "seated-calf-raise": "Seated_Calf_Raise",
  "hanging-leg-raise": "Hanging_Leg_Raise",
  "it-band-foam-roll": "Hamstring-SMR",
  "chin-tuck-neck-reset": "Side_Neck_Stretch",
  "plantar-massage-ball-roll": "Calves-SMR",
};

const EXPLICIT_GIF_FILE: Record<string, string> = {
  "barbell-back-squat": "0043.gif",
  "barbell-bench-press": "0025.gif",
  "dumbbell-bench-press": "0289.gif",
  "incline-dumbbell-press": "0314.gif",
  "conventional-deadlift": "0032.gif",
  "romanian-deadlift": "0085.gif",
  "overhead-barbell-press": "0091.gif",
  "dumbbell-lateral-raise": "0334.gif",
  "cable-triceps-pushdown": "0200.gif",
  "standing-barbell-curl": "0031.gif",
  "seated-cable-row": "0861.gif",
  "bent-over-barbell-row": "0027.gif",
  "lat-pulldown": "0197.gif",
  "pull-up": "0652.gif",
  "barbell-hip-thrust": "3224.gif",
  "leg-press": "0739.gif",
  "leg-extension": "0585.gif",
  "seated-leg-curl": "0599.gif",
};

function resolveMediaAssets(ex: AtlasExercise): {
  img0: string | null;
  img1: string | null;
  gif: string | null;
} {
  const dirs = mediaManifest.imgDirs ?? [];
  const gifs = mediaManifest.gifs ?? [];

  let matchedDir = EXPLICIT_IMG_DIR[ex.id] && dirs.includes(EXPLICIT_IMG_DIR[ex.id])
    ? EXPLICIT_IMG_DIR[ex.id]
    : null;

  if (!matchedDir && dirs.length > 0) {
    const tokens = ex.englishName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2);
    let bestScore = 0;
    for (const dir of dirs) {
      const lowerDir = dir.toLowerCase();
      const score = tokens.reduce((acc, tok) => (lowerDir.includes(tok) ? acc + 1 : acc), 0);
      if (score > bestScore) {
        bestScore = score;
        matchedDir = dir;
      }
    }
  }

  const gifFile = EXPLICIT_GIF_FILE[ex.id] && gifs.includes(EXPLICIT_GIF_FILE[ex.id])
    ? EXPLICIT_GIF_FILE[ex.id]
    : null;

  return {
    img0: matchedDir ? `/exercise-img/${matchedDir}/0.jpg` : null,
    img1: matchedDir ? `/exercise-img/${matchedDir}/1.jpg` : null,
    gif: gifFile ? `/exercise-gif/${gifFile}` : null,
  };
}

export function ExerciseMotionPlayer({ exercise, compact = false }: ExerciseMotionPlayerProps) {
  const assets = useMemo(() => resolveMediaAssets(exercise), [exercise]);
  const [mode, setMode] = useState<"PHOTO_GIF" | "VIDEO">("PHOTO_GIF");
  const [frameIndex, setFrameIndex] = useState<0 | 1>(0);
  const [showGif, setShowGif] = useState<boolean>(true);
  const [imgError, setImgError] = useState<boolean>(false);
  const [youtubeUrlInput, setYoutubeUrlInput] = useState<string>("");

  const primaryMuscleName = getMuscleGroupMeta(exercise.primaryMuscle).name;

  useEffect(() => {
    setMode("PHOTO_GIF");
    setFrameIndex(0);
    setShowGif(Boolean(assets.gif));
    setImgError(false);
    setYoutubeUrlInput("");
  }, [exercise.id, assets.gif]);

  useEffect(() => {
    if (compact || mode !== "PHOTO_GIF" || showGif || !assets.img0 || !assets.img1) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev === 0 ? 1 : 0));
    }, 1400);
    return () => window.clearInterval(timer);
  }, [compact, mode, showGif, assets.img0, assets.img1]);

  const activeVisualSrc = (() => {
    if (imgError) return null;
    if (compact) return assets.img0 ?? assets.gif;
    if (showGif && assets.gif) return assets.gif;
    return frameIndex === 0 ? assets.img0 : assets.img1 ?? assets.img0;
  })();

  if (compact) {
    return (
      <div
        style={{
          position: "relative",
          height: 152,
          borderRadius: 10,
          overflow: "hidden",
          background: "linear-gradient(145deg, #0b0c0e 0%, #16181d 100%)",
          border: "1px solid var(--border-subtle)",
          marginBottom: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {activeVisualSrc ? (
          <img
            src={activeVisualSrc}
            alt={exercise.name}
            onError={() => setImgError(true)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center 20%",
            }}
          />
        ) : (
          <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
            {exercise.englishName}
          </span>
        )}

        <span
          style={{
            position: "absolute",
            bottom: 8,
            right: 8,
            padding: "4px 9px",
            borderRadius: 999,
            background: "rgba(11, 12, 14, 0.86)",
            border: "1px solid rgba(255, 90, 31, 0.48)",
            color: "#ff8a5b",
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {assets.gif ? "▶ GIF & Ảnh mẫu" : "▶ Ảnh 2 pha & Video"}
        </span>
      </div>
    );
  }

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${exercise.englishName} proper form tutorial`
  )}`;

  const extractedYoutubeId = (() => {
    const match = youtubeUrlInput.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : null;
  })();

  return (
    <div
      style={{
        borderRadius: 14,
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        padding: 14,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div className="gymai-segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "PHOTO_GIF"}
            className={`gymai-segmented__btn ${mode === "PHOTO_GIF" ? "gymai-segmented__btn--active" : ""}`}
            onClick={() => setMode("PHOTO_GIF")}
          >
            Ảnh &amp; GIF minh họa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "VIDEO"}
            className={`gymai-segmented__btn ${mode === "VIDEO" ? "gymai-segmented__btn--active" : ""}`}
            onClick={() => setMode("VIDEO")}
          >
            Nhúng Video YouTube
          </button>
        </div>

        {mode === "PHOTO_GIF" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {assets.gif && (
              <button
                type="button"
                className="gymai-studio-dock__play"
                onClick={() => setShowGif(true)}
              >
                GIF chuyển động
              </button>
            )}
            {assets.img0 && (
              <button
                type="button"
                className="gymai-studio-dock__play"
                onClick={() => {
                  setShowGif(false);
                  setFrameIndex(0);
                }}
              >
                Pha 1: Bắt đầu
              </button>
            )}
            {assets.img1 && (
              <button
                type="button"
                className="gymai-studio-dock__play"
                onClick={() => {
                  setShowGif(false);
                  setFrameIndex(1);
                }}
              >
                Pha 2: Đỉnh nhịp
              </button>
            )}
          </div>
        )}
      </div>

      {mode === "PHOTO_GIF" ? (
        <div
          style={{
            position: "relative",
            height: 260,
            borderRadius: 12,
            overflow: "hidden",
            background: "#0b0c0e",
            border: "1px solid var(--border-accent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {activeVisualSrc ? (
            <img
              src={activeVisualSrc}
              alt={exercise.name}
              onError={() => setImgError(true)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
          ) : (
            <div style={{ textAlign: "center", padding: 20, color: "#a1a1aa", fontSize: 13 }}>
              Chưa có file ảnh cục bộ cho bài <strong>{exercise.name}</strong>. Chuyển sang tab{" "}
              <strong>Nhúng Video YouTube</strong> để xem hướng dẫn trực tiếp.
            </div>
          )}

          <div
            style={{
              position: "absolute",
              bottom: 10,
              left: 12,
              right: 12,
              display: "flex",
              justifyContent: "space-between",
              fontSize: 11,
              fontWeight: 600,
              color: "#f4f4f5",
              background: "rgba(11, 12, 14, 0.78)",
              padding: "5px 10px",
              borderRadius: 8,
            }}
          >
            <span>
              {showGif && assets.gif
                ? "Chuyển động lặp liên tục (GIF)"
                : frameIndex === 0
                  ? "Pha 1: Tư thế chuẩn bị"
                  : "Pha 2: Điểm kết thúc biên độ"}
            </span>
            <span style={{ color: "#ff8a5b" }}>{primaryMuscleName}</span>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {extractedYoutubeId ? (
            <div style={{ position: "relative", paddingBottom: "56.25%", height: 0, borderRadius: 12, overflow: "hidden" }}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${extractedYoutubeId}`}
                title={exercise.name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
              />
            </div>
          ) : (
            <div
              style={{
                padding: 18,
                borderRadius: 12,
                background: "#0b0c0e",
                border: "1px solid var(--border-subtle)",
                color: "#f4f4f5",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, color: "#d4d4d8", lineHeight: 1.5 }}>
                Dán link video YouTube hướng dẫn bài <strong>{exercise.name}</strong> để phát trực tiếp
                tại đây, hoặc tìm nhanh trên YouTube:
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  type="url"
                  className="gymai-input"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={youtubeUrlInput}
                  onChange={(e) => setYoutubeUrlInput(e.target.value)}
                  style={{ flex: "1 1 220px" }}
                />
                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="gymai-btn gymai-btn--primary gymai-btn--sm"
                >
                  Tìm video YouTube ↗
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
