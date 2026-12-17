export const WHO_WEEKLY_CARDIO_TARGET_MIN = 150;

export function estimateEpley1Rm(weightKg: number, reps: number): number | null {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps) || weightKg <= 0 || reps <= 0) {
    return null;
  }
  if (reps === 1) {
    return Math.round(weightKg * 10) / 10;
  }
  const raw = weightKg * (1 + reps / 30);
  return Math.round(raw * 10) / 10;
}

export function computeWeeklyCardioProgressPct(actualMinutes: number): number {
  if (!Number.isFinite(actualMinutes) || actualMinutes <= 0) return 0;
  return Math.min(100, Math.round((actualMinutes / WHO_WEEKLY_CARDIO_TARGET_MIN) * 100));
}
