import { describe, expect, it } from "vitest";
import { computeFaultRatePct } from "./trainerBlindReviewHelper";

describe("trainerBlindReviewHelper", () => {
  it("computes fault rate percentage safely", () => {
    expect(computeFaultRatePct(4, 20)).toBe(20);
    expect(computeFaultRatePct(1, 3)).toBe(33.3);
    expect(computeFaultRatePct(5, 0)).toBe(0);
  });
});
