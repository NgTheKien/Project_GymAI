export interface AsianBmiResult {
  bmi: number;
  category: string;
  categoryEn: string;
}

export function calculateAsianBmi(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined
): AsianBmiResult | null {
  if (!weightKg || !heightCm || heightCm <= 0) return null;
  const h = heightCm / 100;
  const bmi = Math.round((weightKg / (h * h)) * 10) / 10;

  if (bmi < 18.5) {
    return { bmi, category: "Thiếu cân", categoryEn: "Underweight" };
  }
  if (bmi < 23) {
    return { bmi, category: "Bình thường", categoryEn: "Normal" };
  }
  if (bmi < 25) {
    return { bmi, category: "Thừa cân", categoryEn: "Overweight" };
  }
  if (bmi < 30) {
    return { bmi, category: "Béo phì độ I", categoryEn: "Obese Class I" };
  }
  return { bmi, category: "Béo phì độ II", categoryEn: "Obese Class II" };
}

export function estimateDeurenbergBodyFat(
  bmi: number | null,
  dateOfBirth: string | null | undefined,
  gender: string | null | undefined
): number | null {
  if (bmi == null || !dateOfBirth || !gender || gender === "OTHER") return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;

  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (
    now.getMonth() < dob.getMonth() ||
    (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())
  ) {
    age--;
  }
  if (age < 18) return null;

  const sex = gender === "MALE" ? 1 : 0;
  const raw = 1.2 * bmi + 0.23 * age - 10.8 * sex - 5.4;
  return Math.round(Math.max(2, Math.min(70, raw)) * 10) / 10;
}

export type MetActivityCategory =
  | "RESISTANCE"
  | "CARDIO"
  | "RUNNING"
  | "WALKING"
  | "CYCLING"
  | "JUMP_ROPE"
  | "HIIT";

export type MetIntensityLevel = "LIGHT" | "MODERATE" | "VIGOROUS";

const MET_TABLE: Record<MetActivityCategory, Record<MetIntensityLevel, number>> = {
  RESISTANCE: { LIGHT: 3.5, MODERATE: 5.0, VIGOROUS: 6.0 },
  CARDIO: { LIGHT: 4.0, MODERATE: 5.0, VIGOROUS: 7.0 },
  RUNNING: { LIGHT: 8.3, MODERATE: 9.8, VIGOROUS: 11.0 },
  WALKING: { LIGHT: 3.3, MODERATE: 3.8, VIGOROUS: 5.0 },
  CYCLING: { LIGHT: 4.0, MODERATE: 6.8, VIGOROUS: 8.0 },
  JUMP_ROPE: { LIGHT: 8.8, MODERATE: 11.0, VIGOROUS: 12.3 },
  HIIT: { LIGHT: 8.0, MODERATE: 10.0, VIGOROUS: 12.0 },
};

export function estimateMetCalories(params: {
  weightKg: number | null | undefined;
  activeMinutes: number;
  category?: MetActivityCategory;
  intensity?: MetIntensityLevel;
}): number | null {
  const { weightKg, activeMinutes, category = "RESISTANCE", intensity = "MODERATE" } = params;
  if (!weightKg || weightKg <= 0 || activeMinutes <= 0) return null;
  const met = MET_TABLE[category]?.[intensity] ?? 5.0;
  const kcal = met * weightKg * (activeMinutes / 60);
  return Math.round(kcal);
}
