import { describe, expect, it } from "vitest";
import {
  calculateAsianBmi,
  estimateDeurenbergBodyFat,
  estimateMetCalories,
} from "./gymflowMetrics";

describe("gymflowMetrics (Asian BMI, Deurenberg & MET)", () => {
  it("classifies Asian WHO BMI thresholds accurately", () => {
    expect(calculateAsianBmi(null, 170)).toBeNull();
    expect(calculateAsianBmi(50, 170)?.category).toBe("Thiếu cân");
    expect(calculateAsianBmi(62, 170)?.category).toBe("Bình thường");
    expect(calculateAsianBmi(69, 170)?.category).toBe("Thừa cân");
    expect(calculateAsianBmi(78, 170)?.category).toBe("Béo phì độ I");
    expect(calculateAsianBmi(95, 170)?.category).toBe("Béo phì độ II");
  });

  it("estimates Deurenberg body fat only for adults >= 18 with MALE/FEMALE", () => {
    const adultDob = "2000-01-01";
    const maleFat = estimateDeurenbergBodyFat(22, adultDob, "MALE");
    const femaleFat = estimateDeurenbergBodyFat(22, adultDob, "FEMALE");
    expect(maleFat).not.toBeNull();
    expect(femaleFat).not.toBeNull();
    expect(femaleFat!).toBeGreaterThan(maleFat!);

    expect(estimateDeurenbergBodyFat(22, adultDob, "OTHER")).toBeNull();
    expect(estimateDeurenbergBodyFat(22, "2015-01-01", "MALE")).toBeNull();
  });

  it("estimates MET calories from weight, active minutes, category & intensity", () => {
    expect(estimateMetCalories({ weightKg: 65, activeMinutes: 60, category: "RESISTANCE", intensity: "MODERATE" })).toBe(325);
    expect(estimateMetCalories({ weightKg: 70, activeMinutes: 30, category: "RUNNING", intensity: "VIGOROUS" })).toBe(385);
    expect(estimateMetCalories({ weightKg: 0, activeMinutes: 45 })).toBeNull();
  });
});
