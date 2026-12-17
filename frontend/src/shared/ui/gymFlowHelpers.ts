export type BiologicalSex = "MALE" | "FEMALE";

/**
 * Deurenberg (1991) body fat estimation from BMI, age, and biological sex:
 * BF% = (1.20 * BMI) + (0.23 * Age) - (10.8 * sexMale) - 5.4
 */
export function computeDeurenbergBodyFatPct(
  bmi: number | null,
  age: number,
  sex: BiologicalSex
): number | null {
  if (bmi == null || !Number.isFinite(bmi) || bmi <= 0) return null;
  if (!Number.isFinite(age) || age < 12 || age > 100) return null;
  const sexFactor = sex === "MALE" ? 1 : 0;
  const raw = 1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4;
  return Math.max(3, Math.min(60, Math.round(raw * 10) / 10));
}

/**
 * Standard MET calorie expenditure: kcal = MET * 3.5 * weightKg / 200 * minutes
 */
export function estimateSessionMetCalories(
  weightKg: number | null,
  minutes: number,
  met: number
): number | null {
  if (weightKg == null || !Number.isFinite(weightKg) || weightKg <= 0) return null;
  if (!Number.isFinite(minutes) || minutes <= 0 || !Number.isFinite(met) || met <= 0) return null;
  return Math.round(((met * 3.5 * weightKg) / 200) * minutes);
}

export interface TemplateExerciseDraft {
  key: string;
  exerciseName: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
  restSeconds: number;
}

export function sanitizeTemplateDrafts(
  drafts: TemplateExerciseDraft[]
): Array<{
  exerciseName: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
  restSeconds: number;
}> {
  return drafts
    .filter((d) => d.exerciseName.trim().length > 0)
    .map((d) => ({
      exerciseName: d.exerciseName.trim(),
      targetSets: Math.max(1, Math.min(20, Math.round(d.targetSets) || 3)),
      targetReps: Math.max(1, Math.min(100, Math.round(d.targetReps) || 8)),
      targetWeightKg: Math.max(0, Math.min(500, Math.round(d.targetWeightKg * 10) / 10)),
      restSeconds: Math.max(15, Math.min(600, Math.round(d.restSeconds) || 90)),
    }));
}
