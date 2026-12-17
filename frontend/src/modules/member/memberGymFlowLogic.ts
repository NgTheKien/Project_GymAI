export type MemberSectionTab = "overview" | "body" | "plan" | "chat";

export interface MemberBodyMetricsInput {
  weightKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
}

export interface MemberBodyMetricsResult {
  bmi: number | null;
  bmiCategoryVi: string;
  bmiCategoryEn: string;
  bodyFatEstimatePct: number | null;
}

export function evaluateMemberBodyMetrics(input: MemberBodyMetricsInput): MemberBodyMetricsResult {
  const { weightKg, heightCm, ageYears, gender } = input;
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) {
    return {
      bmi: null,
      bmiCategoryVi: "Chưa đủ dữ liệu",
      bmiCategoryEn: "Insufficient data",
      bodyFatEstimatePct: null,
    };
  }

  const hMeters = heightCm / 100;
  const bmi = Math.round((weightKg / (hMeters * hMeters)) * 10) / 10;

  let bmiCategoryVi = "Bình thường";
  let bmiCategoryEn = "Normal";
  if (bmi < 18.5) {
    bmiCategoryVi = "Thiếu cân";
    bmiCategoryEn = "Underweight";
  } else if (bmi < 23) {
    bmiCategoryVi = "Bình thường";
    bmiCategoryEn = "Normal";
  } else if (bmi < 25) {
    bmiCategoryVi = "Thừa cân";
    bmiCategoryEn = "Overweight";
  } else if (bmi < 30) {
    bmiCategoryVi = "Béo phì độ I";
    bmiCategoryEn = "Obese Class I";
  } else {
    bmiCategoryVi = "Béo phì độ II";
    bmiCategoryEn = "Obese Class II";
  }

  let bodyFatEstimatePct: number | null = null;
  if (ageYears != null && ageYears >= 18 && gender && gender !== "OTHER") {
    const sexFlag = gender === "MALE" ? 1 : 0;
    const rawFat = 1.2 * bmi + 0.23 * ageYears - 10.8 * sexFlag - 5.4;
    bodyFatEstimatePct = Math.round(Math.max(2, Math.min(70, rawFat)) * 10) / 10;
  }

  return { bmi, bmiCategoryVi, bmiCategoryEn, bodyFatEstimatePct };
}

export function estimateSessionMetKcal(params: {
  weightKg: number | null;
  activeMinutes: number;
  metValue?: number;
}): number | null {
  const { weightKg, activeMinutes, metValue = 5.0 } = params;
  if (!weightKg || weightKg <= 0 || activeMinutes <= 0) return null;
  return Math.round(metValue * weightKg * (activeMinutes / 60));
}

export function filterFutureScheduledIds(
  sessions: Array<{ id: number; startTime: string; status: string }>,
  nowMs: number = Date.now()
): number[] {
  return sessions
    .filter((s) => s.status === "SCHEDULED" && new Date(s.startTime).getTime() > nowMs)
    .map((s) => s.id);
}

export function canRecallWithin15Minutes(createdAtIso: string, nowMs: number = Date.now()): boolean {
  const created = new Date(createdAtIso).getTime();
  if (Number.isNaN(created)) return false;
  return created + 15 * 60 * 1000 - nowMs > 0;
}
