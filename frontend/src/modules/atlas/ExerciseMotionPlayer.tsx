import { useEffect, useState } from "react";
import { getMuscleGroupMeta, type AtlasExercise } from "./trainingAtlasData";

export interface ExerciseMotionPlayerProps {
  exercise: AtlasExercise;
  compact?: boolean;
}

function getHeroPhotoForExercise(ex: AtlasExercise): string | null {
  if (ex.coreAiExercise === "SQUAT") return "/images/hero-squat.png";
  if (ex.coreAiExercise === "BENCH_PRESS") return "/images/bench-press.png";
  if (ex.coreAiExercise === "DEADLIFT") return "/images/deadlift.png";
  return null;
}

type MotionArchetype = "SQUAT" | "PRESS" | "HINGE" | "PULL" | "CORE_MOBILITY";

function resolveArchetype(ex: AtlasExercise): MotionArchetype {
  if (ex.coreAiExercise === "SQUAT" || ex.primaryMuscle === "QUADS" || ex.primaryMuscle === "ADDUCTORS" || ex.primaryMuscle === "CALVES") {
    return "SQUAT";
  }
  if (ex.coreAiExercise === "BENCH_PRESS" || ex.primaryMuscle === "CHEST" || ex.primaryMuscle === "TRICEPS" || ex.primaryMuscle === "SHOULDERS") {
    return "PRESS";
  }
  if (ex.coreAiExercise === "DEADLIFT" || ex.primaryMuscle === "LOWER_BACK" || ex.primaryMuscle === "HAMSTRINGS" || ex.primaryMuscle === "GLUTES") {
    return "HINGE";
  }
  if (ex.primaryMuscle === "LATS" || ex.primaryMuscle === "UPPER_BACK" || ex.primaryMuscle === "BICEPS" || ex.primaryMuscle === "TRAPS") {
    return "PULL";
  }
  return "CORE_MOBILITY";
}

export function ExerciseMotionPlayer({ exercise, compact = false }: ExerciseMotionPlayerProps) {
  const [mode, setMode] = useState<"MOTION" | "VIDEO">("MOTION");
  const [playing, setPlaying] = useState<boolean>(true);
  const [slowMo, setSlowMo] = useState<boolean>(false);
  const [phase, setPhase] = useState<number>(0); // 0..1..0 cycle
  const [youtubeUrlInput, setYoutubeUrlInput] = useState<string>("");

  const photo = getHeroPhotoForExercise(exercise);
  const archetype = resolveArchetype(exercise);
  const primaryMuscleName = getMuscleGroupMeta(exercise.primaryMuscle).name;

  useEffect(() => {
    setMode("MOTION");
    setPhase(0);
    setYoutubeUrlInput("");
  }, [exercise.id]);

  useEffect(() => {
    if (compact || !playing || mode !== "MOTION") return;
    let frameId = 0;
    const start = performance.now();
    const periodMs = slowMo ? 4400 : 2400;

    const tick = (now: number) => {
      const t = ((now - start) % periodMs) / periodMs;
      const wave = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
      setPhase(wave);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [compact, playing, slowMo, mode]);

  const p = compact ? 0.55 : phase;

  // Kinematic stick-figure coordinates (viewBox 0 0 320 200)
  const renderKinematicSvg = () => {
    if (archetype === "SQUAT") {
      const hipY = 86 + p * 44;
      const hipX = 148 - p * 18;
      const kneeX = 176 + p * 14;
      const kneeY = 132 + p * 6;
      const ankleX = 162;
      const ankleY = 176;
      const shoulderX = hipX + 14 + p * 10;
      const shoulderY = hipY - 46;
      const angleDeg = Math.round(172 - p * 84);

      return (
        <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", display: "block" }}>
          <line x1="40" y1="180" x2="280" y2="180" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          {/* Barbell */}
          <line x1={shoulderX - 28} y1={shoulderY - 4} x2={shoulderX + 28} y2={shoulderY - 4} stroke="#ff8a5b" strokeWidth="4" strokeLinecap="round" />
          <circle cx={shoulderX - 28} cy={shoulderY - 4} r="9" fill="#ff5a1f" />
          <circle cx={shoulderX + 28} cy={shoulderY - 4} r="9" fill="#ff5a1f" />
          {/* Skeleton */}
          <line x1={shoulderX} y1={shoulderY} x2={hipX} y2={hipY} stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          <line x1={hipX} y1={hipY} x2={kneeX} y2={kneeY} stroke="#ff5a1f" strokeWidth="4.5" strokeLinecap="round" />
          <line x1={kneeX} y1={kneeY} x2={ankleX} y2={ankleY} stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          {/* Head & Joints */}
          <circle cx={shoulderX + 6} cy={shoulderY - 18} r="10" fill="#e4e4e7" />
          <circle cx={shoulderX} cy={shoulderY} r="5" fill="#4ade80" />
          <circle cx={hipX} cy={hipY} r="6" fill="#ff5a1f" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx={kneeX} cy={kneeY} r="6.5" fill="#ff5a1f" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx={ankleX} cy={ankleY} r="5" fill="#38bdf8" />
          <text x="16" y="26" fill="#ff8a5b" fontSize="11" fontWeight="700">
            GÓC GỐI: {angleDeg}°
          </text>
        </svg>
      );
    }

    if (archetype === "PRESS") {
      const barY = 66 + p * 46;
      const elbowY = 118 + p * 22;
      const elbowAngle = Math.round(168 - p * 82);

      return (
        <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", display: "block" }}>
          {/* Flat Bench */}
          <rect x="75" y="132" width="160" height="10" rx="4" fill="rgba(255,255,255,0.22)" />
          <line x1="95" y1="142" x2="95" y2="178" stroke="rgba(255,255,255,0.22)" strokeWidth="4" />
          <line x1="215" y1="142" x2="215" y2="178" stroke="rgba(255,255,255,0.22)" strokeWidth="4" />
          {/* Lifter */}
          <circle cx="96" cy="118" r="10" fill="#e4e4e7" />
          <line x1="112" y1="124" x2="188" y2="124" stroke="#f4f4f5" strokeWidth="5" strokeLinecap="round" />
          <line x1="188" y1="124" x2="218" y2="152" stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          <line x1="218" y1="152" x2="224" y2="178" stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          {/* Arm & Barbell */}
          <line x1="132" y1="124" x2="148" y2={elbowY} stroke="#ff5a1f" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="148" y1={elbowY} x2="132" y2={barY} stroke="#ff8a5b" strokeWidth="4" strokeLinecap="round" />
          <line x1="104" y1={barY} x2="160" y2={barY} stroke="#ff5a1f" strokeWidth="4" />
          <circle cx="132" cy={barY} r="9" fill="#ff5a1f" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="148" cy={elbowY} r="5.5" fill="#fbbf24" />
          <text x="16" y="26" fill="#ff8a5b" fontSize="11" fontWeight="700">
            GÓC KHUỶU: {elbowAngle}°
          </text>
        </svg>
      );
    }

    if (archetype === "HINGE") {
      const torsoAngle = p * 54;
      const rad = (torsoAngle * Math.PI) / 180;
      const hipX = 142 - p * 14;
      const hipY = 112 + p * 12;
      const shoulderX = hipX + Math.sin(rad) * 56;
      const shoulderY = hipY - Math.cos(rad) * 56;
      const barY = Math.min(168, shoulderY + 52);
      const hipAngle = Math.round(175 - p * 78);

      return (
        <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", display: "block" }}>
          <line x1="40" y1="180" x2="280" y2="180" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <line x1={shoulderX} y1={shoulderY} x2={hipX} y2={hipY} stroke="#ff5a1f" strokeWidth="4.5" strokeLinecap="round" />
          <line x1={hipX} y1={hipY} x2={156 + p * 8} y2={146} stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          <line x1={156 + p * 8} y1={146} x2={154} y2={178} stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          <line x1={shoulderX} y1={shoulderY} x2={shoulderX + 4} y2={barY} stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={shoulderX + 4} cy={barY} r="10" fill="#ff5a1f" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx={shoulderX + 8} cy={shoulderY - 16} r="10" fill="#e4e4e7" />
          <circle cx={hipX} cy={hipY} r="6" fill="#4ade80" />
          <text x="16" y="26" fill="#ff8a5b" fontSize="11" fontWeight="700">
            GÓC BẢN LỀ HÔNG: {hipAngle}°
          </text>
        </svg>
      );
    }

    if (archetype === "PULL") {
      const handleY = 48 + p * 58;
      const elbowY = handleY + 24;

      return (
        <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", display: "block" }}>
          <line x1="90" y1="26" x2="230" y2="26" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
          <line x1="160" y1="26" x2="160" y2={handleY} stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 3" />
          <line x1="126" y1={handleY} x2="194" y2={handleY} stroke="#ff5a1f" strokeWidth="4.5" strokeLinecap="round" />
          {/* Seated Body */}
          <circle cx="160" cy="88" r="10" fill="#e4e4e7" />
          <line x1="160" y1="102" x2="160" y2="152" stroke="#f4f4f5" strokeWidth="5" strokeLinecap="round" />
          <line x1="160" y1="152" x2="196" y2="152" stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          <line x1="196" y1="152" x2="196" y2="178" stroke="#f4f4f5" strokeWidth="4" strokeLinecap="round" />
          {/* Arms */}
          <line x1="144" y1="106" x2="122" y2={elbowY} stroke="#ff5a1f" strokeWidth="4" strokeLinecap="round" />
          <line x1="122" y1={elbowY} x2="132" y2={handleY} stroke="#ff8a5b" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="176" y1="106" x2="198" y2={elbowY} stroke="#ff5a1f" strokeWidth="4" strokeLinecap="round" />
          <line x1="198" y1={elbowY} x2="188" y2={handleY} stroke="#ff8a5b" strokeWidth="3.5" strokeLinecap="round" />
          <text x="16" y="26" fill="#ff8a5b" fontSize="11" fontWeight="700">
            QUỸ ĐẠO KÉO · {primaryMuscleName.toUpperCase()}
          </text>
        </svg>
      );
    }

    // CORE_MOBILITY
    const arcLift = p * 16;
    return (
      <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", display: "block" }}>
        <line x1="40" y1="164" x2="280" y2="164" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
        <circle cx="88" cy={126 - arcLift * 0.4} r="10" fill="#e4e4e7" />
        <line x1="100" y1={134 - arcLift * 0.4} x2="168" y2={134 - arcLift} stroke="#ff5a1f" strokeWidth="5" strokeLinecap="round" />
        <line x1="168" y1={134 - arcLift} x2="236" y2="156" stroke="#f4f4f5" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="104" y1={134 - arcLift * 0.4} x2="104" y2="160" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="168" cy={134 - arcLift} r="6" fill="#4ade80" />
        <text x="16" y="26" fill="#ff8a5b" fontSize="11" fontWeight="700">
          ỔN ĐỊNH &amp; PHỤC HỒI · {primaryMuscleName.toUpperCase()}
        </text>
      </svg>
    );
  };

  if (compact) {
    return (
      <div
        style={{
          position: "relative",
          height: 148,
          borderRadius: 10,
          overflow: "hidden",
          background: "linear-gradient(145deg, #0b0c0e 0%, #16181d 100%)",
          border: "1px solid var(--border-subtle)",
          marginBottom: 10,
        }}
      >
        {photo ? (
          <>
            <img
              src={photo}
              alt={exercise.name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 25%",
                opacity: 0.78,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(180deg, transparent 20%, rgba(11,12,14,0.88) 100%)",
              }}
            />
          </>
        ) : (
          renderKinematicSvg()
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
            fontWeight: 700,
          }}
        >
          ▶ Video &amp; Mô phỏng 2D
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

  const phaseLabel =
    p < 0.25 ? "Pha chuẩn bị / Đỉnh nhịp" : p > 0.75 ? "Điểm đáy / Giữ căng cơ" : "Pha chuyển động kiểm soát";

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
            aria-selected={mode === "MOTION"}
            className={`gymai-segmented__btn ${mode === "MOTION" ? "gymai-segmented__btn--active" : ""}`}
            onClick={() => setMode("MOTION")}
          >
            Mô phỏng khớp 2D
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "VIDEO"}
            className={`gymai-segmented__btn ${mode === "VIDEO" ? "gymai-segmented__btn--active" : ""}`}
            onClick={() => setMode("VIDEO")}
          >
            Nhúng Video hướng dẫn
          </button>
        </div>

        {mode === "MOTION" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              className="gymai-studio-dock__play"
              onClick={() => setPlaying((prev) => !prev)}
            >
              {playing ? "⏸ Tạm dừng" : "▶ Chạy tiếp"}
            </button>
            <button
              type="button"
              className="gymai-studio-dock__play"
              onClick={() => setSlowMo((prev) => !prev)}
            >
              {slowMo ? "Tốc độ: 0.5x" : "Tốc độ: 1.0x"}
            </button>
          </div>
        )}
      </div>

      {mode === "MOTION" ? (
        <div>
          <div
            style={{
              position: "relative",
              height: 220,
              borderRadius: 12,
              overflow: "hidden",
              background: "#0b0c0e",
              border: "1px solid var(--border-accent)",
            }}
          >
            {photo && (
              <img
                src={photo}
                alt={exercise.name}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: 0.28,
                }}
              />
            )}
            <div style={{ position: "relative", zIndex: 2, width: "100%", height: "100%" }}>
              {renderKinematicSvg()}
            </div>
            <div
              style={{
                position: "absolute",
                bottom: 10,
                left: 12,
                right: 12,
                zIndex: 3,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                fontWeight: 700,
                color: "#e4e4e7",
              }}
            >
              <span>{phaseLabel}</span>
              <span style={{ color: "#ff8a5b" }}>{primaryMuscleName}</span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(p * 100)}
            aria-label="Tua pha chuyển động bài tập"
            onChange={(e) => {
              setPlaying(false);
              setPhase(Number(e.target.value) / 100);
            }}
            style={{ width: "100%", marginTop: 10, accentColor: "var(--brand-orange)" }}
          />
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
                tại đây, hoặc mở video mẫu trên YouTube:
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
