import { describe, expect, it } from "vitest";
import {
  ageFromBirthYear,
  bmiRulerPercent,
  estimateSessionMetKcal,
  evaluateMemberBodyMetrics,
  lookupMet,
} from "./memberGymFlowLogic";

describe("evaluateMemberBodyMetrics (Asian WHO IDI & WPRO cut-offs)", () => {
  const base = { heightCm: 170, ageYears: 25, gender: "MALE" as const };
  it.each([
    [50, "Thiếu cân"],
    [60, "Bình thường"],
    [68, "Thừa cân"],
    [75, "Béo phì độ I"],
    [90, "Béo phì độ II"],
  ])("weight %s kg -> %s", (w, label) => {
    expect(evaluateMemberBodyMetrics({ ...base, weightKg: w }).bmiCategoryVi).toBe(label);
  });

  it("applies Deurenberg only for adults with male/female", () => {
    // BMI 22.1 -> 1.2*22.1 + 0.23*25 - 10.8 - 5.4 = 16.1
    expect(evaluateMemberBodyMetrics({ ...base, weightKg: 64 }).bodyFatEstimatePct).toBe(16.1);
    expect(evaluateMemberBodyMetrics({ ...base, weightKg: 64, ageYears: 16 }).bodyFatEstimatePct).toBeNull();
    expect(evaluateMemberBodyMetrics({ ...base, weightKg: 64, gender: "OTHER" }).bodyFatEstimatePct).toBeNull();
  });

  it("returns null BMI without height", () => {
    expect(evaluateMemberBodyMetrics({ ...base, heightCm: null, weightKg: 64 }).bmi).toBeNull();
  });
});

describe("MET calories", () => {
  it("looks up MET by activity and intensity", () => {
    expect(lookupMet("STRENGTH", "VIGOROUS")).toBe(6.0);
    expect(lookupMet("CARDIO", "LIGHT")).toBe(3.5);
  });
  it("kcal = MET x kg x hours", () => {
    expect(estimateSessionMetKcal({ weightKg: 70, activeMinutes: 60, metValue: 6 })).toBe(420);
    expect(estimateSessionMetKcal({ weightKg: 70, activeMinutes: 0 })).toBeNull();
  });
});

describe("helpers", () => {
  it("clamps ruler position between 0 and 100", () => {
    expect(bmiRulerPercent(10)).toBe(0);
    expect(bmiRulerPercent(40)).toBe(100);
  });
  it("derives age from birth year", () => {
    expect(ageFromBirthYear(2000, new Date("2026-12-17"))).toBe(26);
    expect(ageFromBirthYear(null)).toBeNull();
  });
});
