import { describe, expect, it } from "vitest";
import {
  computeDeurenbergBodyFatPct,
  estimateSessionMetCalories,
  sanitizeTemplateDrafts,
} from "./gymFlowHelpers";

describe("gymFlowHelpers", () => {
  it("calculates Deurenberg body fat percentage accurately", () => {
    // 1.2 * 22.5 + 0.23 * 25 - 10.8 - 5.4 = 27 + 5.75 - 16.2 = 16.55 -> 16.6
    expect(computeDeurenbergBodyFatPct(22.5, 25, "MALE")).toBe(16.5);
    expect(computeDeurenbergBodyFatPct(22.5, 25, "FEMALE")).toBe(27.4);
    expect(computeDeurenbergBodyFatPct(null, 25, "MALE")).toBeNull();
  });

  it("estimates MET calories from weight, duration, and intensity", () => {
    // 6.0 * 3.5 * 70 / 200 * 45 = 330.75 -> 331
    expect(estimateSessionMetCalories(70, 45, 6.0)).toBe(331);
    expect(estimateSessionMetCalories(null, 45, 6.0)).toBeNull();
  });

  it("filters blank rows and clamps multi-exercise template drafts", () => {
    const clean = sanitizeTemplateDrafts([
      { key: "1", exerciseName: "  Barbell Squat ", targetSets: 4, targetReps: 6, targetWeightKg: 80, restSeconds: 120 },
      { key: "2", exerciseName: "   ", targetSets: 3, targetReps: 10, targetWeightKg: 20, restSeconds: 60 },
      { key: "3", exerciseName: "Romanian Deadlift", targetSets: 3, targetReps: 10, targetWeightKg: 60, restSeconds: 90 },
    ]);
    expect(clean).toHaveLength(2);
    expect(clean[0]?.exerciseName).toBe("Barbell Squat");
    expect(clean[1]?.restSeconds).toBe(90);
  });
});
