import type { ExerciseType } from "./videoApi";

const WORKOUT_FREE_VIDEOS_CDN =
  "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.0.0/media/video";

const EXERCISE_TYPE_VIDEO_SLUG: Record<ExerciseType, string> = {
  SQUAT: "barbell-back-squat.mp4",
  BENCH_PRESS: "close-grip-bench-press.mp4",
  DEADLIFT: "stiff-leg-deadlift.mp4",
};

const KB_CODE_VIDEO_SLUG: Record<string, string> = {
  BARBELL_BACK_SQUAT: "barbell-back-squat.mp4",
  BARBELL_SQUAT: "barbell-back-squat.mp4",
  SQUAT: "barbell-back-squat.mp4",
  HACK_SQUAT: "machine-hack-squat.mp4",
  MACHINE_HACK_SQUAT: "machine-hack-squat.mp4",
  BARBELL_BENCH_PRESS: "close-grip-bench-press.mp4",
  CLOSE_GRIP_BENCH_PRESS: "close-grip-bench-press.mp4",
  BENCH_PRESS: "close-grip-bench-press.mp4",
  DUMBBELL_BENCH_PRESS: "dumbbell-bench-press.mp4",
  INCLINE_BENCH_PRESS: "incline-bench-press.mp4",
  BARBELL_DEADLIFT: "stiff-leg-deadlift.mp4",
  STIFF_LEG_DEADLIFT: "stiff-leg-deadlift.mp4",
  DEADLIFT: "stiff-leg-deadlift.mp4",
  BARBELL_HIP_THRUST: "barbell-hip-thrust.mp4",
  INCLINE_DUMBBELL_CURL: "incline-dumbbell-curl.mp4",
  EZ_BAR_SKULLCRUSHER: "ez-bar-skullcrusher.mp4",
};

/**
 * Resolves a CC0 1.0 (no attribution required) H.264 MP4 clip from
 * namnq/workout-free-videos@v2.0.0 on jsDelivr CDN.
 */
export function resolveWorkoutVideoUrl(
  exerciseCode?: string | null,
  fallbackExercise: ExerciseType = "SQUAT"
): string {
  const normalized = (exerciseCode ?? "").trim().toUpperCase();
  if (normalized && KB_CODE_VIDEO_SLUG[normalized]) {
    return `${WORKOUT_FREE_VIDEOS_CDN}/${KB_CODE_VIDEO_SLUG[normalized]}`;
  }
  if (normalized.includes("BENCH")) {
    return `${WORKOUT_FREE_VIDEOS_CDN}/${EXERCISE_TYPE_VIDEO_SLUG.BENCH_PRESS}`;
  }
  if (normalized.includes("DEADLIFT") || normalized.includes("HINGE")) {
    return `${WORKOUT_FREE_VIDEOS_CDN}/${EXERCISE_TYPE_VIDEO_SLUG.DEADLIFT}`;
  }
  return `${WORKOUT_FREE_VIDEOS_CDN}/${EXERCISE_TYPE_VIDEO_SLUG[fallbackExercise]}`;
}
