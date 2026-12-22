import { describe, expect, it } from "vitest";
import { computeWeeklyCardioProgressPct, estimateEpley1Rm } from "./memberQuickSummaryLogic";

describe("memberQuickSummaryLogic", () => {
  it("computes Epley 1RM for single and multi-rep sets", () => {
    expect(estimateEpley1Rm(100, 1)).toBe(100);
    expect(estimateEpley1Rm(80, 5)).toBe(93.3);
    expect(estimateEpley1Rm(0, 5)).toBeNull();
  });

  it("caps weekly cardio progress percentage at 100%", () => {
    expect(computeWeeklyCardioProgressPct(75)).toBe(50);
    expect(computeWeeklyCardioProgressPct(200)).toBe(100);
    expect(computeWeeklyCardioProgressPct(-10)).toBe(0);
  });
});
